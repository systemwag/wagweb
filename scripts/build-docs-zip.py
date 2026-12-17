"""Пакет документов для страницы «Заказчикам»: python scripts/build-docs-zip.py

Собирает public/docs/wag-documents.zip. Запускать после замены карточки компании,
перечня оснащения или сканов лицензий, иначе в архиве останутся старые файлы.
"""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

PUBLIC = Path(__file__).resolve().parent.parent / 'public'
FILES = [
    ('company-card-light.pdf', 'Карточка компании.pdf'),
    ('docs/wag-equipment.pdf', 'Техническое оснащение.pdf'),
    ('licenses/license-smr.jpg', 'Лицензия — строительно-монтажные работы.jpg'),
    ('licenses/license-pd-2025.jpg', 'Лицензия — проектная деятельность.jpg'),
    ('licenses/license-eco.jpg', 'Лицензия — охрана окружающей среды.jpg'),
    ('licenses/accr-supervision-wag.jpg', 'Аккредитация — технический надзор.jpg'),
    ('licenses/accr-tech-survey.jpg', 'Аккредитация — обследование зданий.jpg'),
    ('licenses/accr-project-mgmt.jpg', 'Аккредитация — управление проектами.jpg'),
    ('licenses/accr-supervision-gcp.jpg', 'Аккредитация — технический надзор, Global Construction Project.jpg'),
]

out = PUBLIC / 'docs/wag-documents.zip'
with ZipFile(out, 'w', ZIP_DEFLATED) as z:
    for source, name in FILES:
        # Дата постоянная: тот же набор файлов даёт тот же архив
        z.writestr(ZipInfo(f'West Arlan Group/{name}', (2026, 1, 1, 0, 0, 0)), (PUBLIC / source).read_bytes(), ZIP_DEFLATED)
print(f'{out}: {len(FILES)} файлов, {out.stat().st_size / 1e6:.1f} МБ')
