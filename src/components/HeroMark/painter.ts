import { buildColumns, buildLines, buildMark, HALF, LINE_STRIDE, STRIDE } from './geometry';
import type { Pose } from './motion';
import { ATTRIBUTES, DISTANCE, fragment, LINE_ATTRIBUTES, lineFragment, lineVertex, vertex } from './shaders';

/** Толщина линий чертежа, доля стороны поля. Такая же у .flat в HeroMark.module.css. */
const LINE = 0.0032;

/** Рисует знак в заданной позе. null — программы не собрались. */
export async function createPainter(gl: WebGL2RenderingContext): Promise<((pose: Pose) => void) | null> {
  // Расширение — до сборки: без него проверка готовности останавливает страницу, на Windows на сотни миллисекунд
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const programs = [[vertex, fragment], [lineVertex, lineFragment]].map((sources) => {
    const program = gl.createProgram();
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    return program;
  });
  while (parallel && !gl.isContextLost() && !programs.every((program) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) {
    await new Promise((done) => setTimeout(done, 16));
  }
  if (!programs.every((program) => gl.getProgramParameter(program, gl.LINK_STATUS))) return null;

  const [metal, ink] = programs.map((program) => {
    const at: Record<string, WebGLUniformLocation | null> = {};
    for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      const { name } = gl.getActiveUniform(program, i)!;
      at[name.replace('[0]', '')] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  });

  const mesh = (data: Float32Array, stride: number, attributes: number[][], divisor: number) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [index, size, offset] of attributes) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(index, divisor);
    }
    return { array, count: data.length / stride };
  };
  const mark = mesh(buildMark(), STRIDE, ATTRIBUTES, 0), columns = mesh(buildColumns(), STRIDE, ATTRIBUTES, 0);
  const drawing = buildLines(), edges = mesh(drawing.edges, LINE_STRIDE, LINE_ATTRIBUTES, 1), sections = mesh(drawing.sections, LINE_STRIDE, LINE_ATTRIBUTES, 1);

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.polygonOffset(2, 4);
  gl.blendColor(0, 0, 0, 0.6);

  const solids = ({ array, count }: typeof mark, times: number) => {
    gl.bindVertexArray(array);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, count, times);
  };

  return (pose) => {
    const side = gl.drawingBufferWidth, [x, y, place, heat] = pose.cut, cut = place < 2;
    gl.viewport(0, 0, side, side);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const { program, at } of [metal, ink]) {
      gl.useProgram(program);
      gl.uniformMatrix3fv(at.uTurn, false, pose.turn);
      gl.uniform3fv(at.uShift, pose.shift);
      gl.uniform2f(at.uLens, (2 * DISTANCE) / pose.field, side / 2);
      gl.uniform4f(at.uCut, x, y, cut || program === metal.program ? place : -9, heat);
    }
    /** wide — толщина, pen — докуда дошло перо, яркость пера и карандаша. Из двух линий видна светлая: на стыках нет узелков. */
    const strokes = ({ array, count }: typeof edges, wide: number, pen: ArrayLike<number>, times = count) => {
      gl.useProgram(ink.program);
      gl.uniform1f(ink.at.uWide, (wide * LINE * side) / 2);
      gl.uniform3f(ink.at.uPen, pen[0], pen[1], pen[2]);
      gl.bindVertexArray(array);
      gl.blendEquation(gl.MAX);
      gl.depthMask(false);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, times);
      gl.depthMask(true);
      gl.blendEquation(gl.FUNC_ADD);
    };

    if (pose.pen[1] > 0) { // плоский чертёж лежит на верхней грани, пока её не закроет металл
      gl.uniform2f(ink.at.uDepth, pose.slab[0] + pose.slab[1] - pose.slab[2], 0);
      strokes(edges, 1, pose.pen, drawing.contour);
    }

    const { at } = metal;
    gl.useProgram(metal.program);
    gl.uniform1f(at.uFill, pose.fill);
    gl.uniform3fv(at.uBeam, pose.beam);
    gl.uniform2fv(at.uRise, pose.rise);
    gl.uniform4fv(at.uSlab, pose.slab);
    gl.uniform4fv(at.uGap, pose.gap);
    if (cut) { // сперва сам срез — его видно на месте изнанки, — потом стенки: край среза сглажен поверх него
      gl.cullFace(gl.FRONT);
      solids(mark, 1);
      gl.disable(gl.DEPTH_TEST); // и ещё раз под сглаженную кромку ближней стенки: иначе там тёмная черта
      gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
      solids(mark, 1);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.cullFace(gl.BACK);
    }
    if (pose.count) solids(mark, pose.count);

    if (pose.columns[1] > 0) {
      gl.uniform4f(at.uSlab, pose.columns[0], pose.columns[1], 0.003, 0.003);
      gl.uniform4f(at.uGap, 9, 9, 0, 0.45);
      gl.uniform3f(at.uBeam, 0, 0, 1);
      gl.uniform2f(at.uRise, 0, 0);
      solids(columns, 1);
    }

    if (cut) { // выше среза — тёмное стекло, по нему рёбра и сечения
      gl.uniform4f(at.uCut, -x, -y, -place, 0);
      gl.blendFuncSeparate(gl.ZERO, gl.ONE, gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      solids(mark, 1);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(ink.program);
      gl.uniform2f(ink.at.uDepth, 0, HALF);
      gl.disable(gl.DEPTH_TEST);
      strokes(edges, 0.6, [2, 0.28, 0]); // рёбра, закрытые самим знаком, — бледно
      gl.enable(gl.DEPTH_TEST);
      strokes(edges, 1, [2, 1, 0]);
      strokes(sections, 0.6, [2, 0.36, 0]);
    }
  };
}
