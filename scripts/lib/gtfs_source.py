"""GTFS ZIP/CSV 读取公共底座：只读，不推断线路、运营日或车次。"""
import csv
import hashlib
import io
from pathlib import Path


def rows(archive, name, *, required=True, allow_nested=False):
    """流式读取 UTF-8/BOM CSV；禁止同名表的歧义，不解压到磁盘。"""
    matches = [
        item for item in archive.infolist()
        if (item.filename.rsplit("/", 1)[-1] if allow_nested else item.filename) == name
    ]
    if not matches and not required:
        return
    if len(matches) != 1:
        raise ValueError("missing or ambiguous " + name)
    with archive.open(matches[0]) as raw:
        with io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as stream:
            yield from csv.DictReader(stream)


def sha256_file(path):
    with Path(path).open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()
