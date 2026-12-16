#!/usr/bin/env python3
"""Собирает сцены-чертежи для сайта из векторных PDF проектов.

  python scripts/build-drawing-scenes.py                      # все сцены
  python scripts/build-drawing-scenes.py bridge road          # выборочно
  python scripts/build-drawing-scenes.py --src "Z:/WAG/_site-originals"

Нужны Python 3 и pymupdf. PDF-исходники лежат вне репозитория (--src).
Результат:
  src/components/Drawings/scenes/<сцена>.<full|mobile>.json — линии для анимации
  public/drawings/<сцена>.<full|mobile>.svg                — готовый чертёж (без JS)

Что берётся из листов, а что достроено, записано в шапке каждого модуля
scripts/drawing_scenes/<сцена>.py. Числа на чертежах — только с листов.
"""
import argparse
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True

SCENES = {
    'bridge': 'Мост',
    'road': 'Автомобильная дорога',
    'powerline': 'Линия электропередачи 110 кВ',
    'plant': 'Промышленный объект',
    'networks': 'Инженерные сети',
    'railway': 'Железная дорога',
}


def main():
    sys.stdout.reconfigure(encoding='utf8')
    ap = argparse.ArgumentParser()
    ap.add_argument('scenes', nargs='*', choices=[*SCENES, []])
    ap.add_argument('--src', default='Z:/WAG/_site-originals')
    a = ap.parse_args()
    out_data = os.path.join(ROOT, 'src', 'components', 'Drawings', 'scenes')
    out_svg = os.path.join(ROOT, 'public', 'drawings')
    os.makedirs(out_data, exist_ok=True)
    os.makedirs(out_svg, exist_ok=True)
    for sid in a.scenes or SCENES:
        mod = importlib.import_module(f'drawing_scenes.{sid}')
        for scene in mod.build(a.src):
            scene.save(out_data, out_svg, SCENES[sid])


if __name__ == '__main__':
    main()
