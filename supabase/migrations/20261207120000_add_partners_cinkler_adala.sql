-- Два новых партнёра для бегущей строки на главной (components/Partners).
--
-- Логотипы лежат в public/partners/ и попадают на прод только с деплоем
-- сайта. Применять миграцию ПОСЛЕ деплоя, иначе на главной будут две
-- битые картинки.
--
-- cinkler.png — из каталога компании «Цинклер»: белый знак и надпись перекрашены
-- в синий фон каталога (#03669B), жёлтая вставка своя — в оригинале логотип
-- белый на синем и пропадал бы на белой плашке. adala-group.png — чёрный на
-- прозрачном фоне.
--
-- Повторный запуск ничего не дублирует: строка добавляется, только если
-- логотипа ещё нет в таблице (например, его уже завели через /admin/partners).

insert into partners (name, logo_url, order_index, published)
select v.name, v.logo_url, v.order_index, true
from (values
  ('Цинклер',     '/partners/cinkler.png',     16),
  ('Adala Group', '/partners/adala-group.png', 17)
) as v(name, logo_url, order_index)
where not exists (select 1 from partners p where p.logo_url = v.logo_url);
