/**
 * Очередь: на странице движется один чертёж. Кто чертит, держит очередь;
 * остальные ждут, пока он дочертит, остановится или уйдёт с экрана.
 */
let owner: object | null = null;

export function takeTurn(me: object): boolean {
  if (owner && owner !== me) return false;
  owner = me;
  return true;
}

export function endTurn(me: object) {
  if (owner === me) owner = null;
}
