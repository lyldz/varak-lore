"""OPDS Atom parse and XXE/DTD rejection (lore.opds.parse)."""
from __future__ import annotations

import pytest

from lore.opds.parse import (
    SERIES_SORT_REL, FeedRefused, fill_search, parse_feed, parse_opensearch, parse_series_title, parse_xml,
)

BASE = "https://books.test/api/v1/opds"

FEED = b"""<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>BookOrbit</title>
  <link rel="search" href="/api/v1/opds/search.xml" type="application/opensearchdescription+xml"/>
  <entry>
    <id>urn:book:1</id>
    <title>A Study in Scarlet</title>
    <author><name>Arthur Conan Doyle</name></author>
    <link rel="http://opds-spec.org/acquisition" type="application/epub+zip"
          href="/api/v1/opds/download/1"/>
  </entry>
  <entry>
    <id>nav-all</id>
    <title>All Books</title>
    <link rel="subsection" type="application/atom+xml;profile=opds-catalog"
          href="/api/v1/opds/catalog"/>
  </entry>
</feed>
"""

XXE = b"""<?xml version="1.0"?>
<!DOCTYPE feed [
  <!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>&xxe;</title>
</feed>
"""

OSD = b"""<?xml version="1.0"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <Url type="application/atom+xml" template="/api/v1/opds/catalog?q={searchTerms}"/>
</OpenSearchDescription>
"""


def test_parse_lists_books_and_navigation():
    feed = parse_feed(FEED, BASE)
    assert feed.title == "BookOrbit"
    assert feed.search_href == "https://books.test/api/v1/opds/search.xml"
    book, nav = feed.entries
    assert book.title == "A Study in Scarlet"
    assert book.authors == ["Arthur Conan Doyle"]
    assert book.epub_href == "https://books.test/api/v1/opds/download/1"
    assert nav.nav_href == "https://books.test/api/v1/opds/catalog"
    assert nav.epub_href is None


def test_xxe_and_dtd_are_rejected():
    with pytest.raises(FeedRefused, match="DTD or entities"):
        parse_xml(XXE)
    with pytest.raises(FeedRefused, match="DTD or entities"):
        parse_feed(XXE, BASE)
    sneaky = FEED.replace(b"<title>BookOrbit</title>",
                          b"<!DOCTYPE feed><title>BookOrbit</title>")
    with pytest.raises(FeedRefused, match="DTD or entities"):
        parse_feed(sneaky, BASE)


def test_opensearch_template_and_fill():
    template = parse_opensearch(OSD, BASE)
    assert template == "https://books.test/api/v1/opds/catalog?q={searchTerms}"
    assert fill_search(template, "doyle scarlett") == (
        "https://books.test/api/v1/opds/catalog?q=doyle%20scarlett")


def series_feed(entries: str) -> bytes:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>BookOrbit</title>
  {entries}
</feed>
""".encode()


def series_entry(ident: str, title: str, series_title: str | None = None,
                 rel: str = SERIES_SORT_REL) -> str:
    link = ""
    if series_title is not None:
        link = (f'<link rel="{rel}" href="/api/v1/opds/catalog?seriesId=9" '
                f'title="{series_title}"/>')
    return f"""
  <entry>
    <id>urn:book:{ident}</id>
    <title>{title}</title>
    <author><name>An Author</name></author>
    {link}
    <link rel="http://opds-spec.org/acquisition" type="application/epub+zip"
          href="/api/v1/opds/download/{ident}.epub"/>
  </entry>
"""


def test_series_sort_link_parses_whole_decimal_and_comma_indexes():
    feed = parse_feed(series_feed("".join([
        series_entry("1", "Melekler ve Şeytanlar", "Robert Langdon #1"),
        series_entry("2", "Da Vinci Şifresi", "Robert Langdon #2"),
        series_entry("25", "Hizmetci 2.5", "Hizmetci #2.5"),
        series_entry("comma", "Hizmetci Virgul", "Hizmetci #2,5"),
        series_entry("custom", "Dune", "Dune #3", rel="https://opds.example/sort/series"),
    ])), BASE)
    one, two, half, comma, custom = feed.entries
    assert (one.series, one.series_index) == ("Robert Langdon", 1)
    assert type(one.series_index) is int
    assert (two.series, two.series_index) == ("Robert Langdon", 2)
    assert type(two.series_index) is int
    assert (half.series, half.series_index) == ("Hizmetci", 2.5)
    assert (comma.series, comma.series_index) == ("Hizmetci", 2.5)
    assert (custom.series, custom.series_index) == ("Dune", 3)


def test_series_sort_link_unnumbered_missing_and_malformed_titles():
    feed = parse_feed(series_feed("".join([
        series_entry("plain", "Asla Geri Adım Atma", "Bill Hodges"),
        series_entry("missing", "Senda Seri Yok"),
        series_entry("bad", "Bozuk Seri", "Bozuk Seri #abc"),
        series_entry("empty", "Bos Baslik", ""),
    ])), BASE)
    plain, missing, bad, empty = feed.entries
    assert (plain.series, plain.series_index) == ("Bill Hodges", None)
    assert (missing.series, missing.series_index) == (None, None)
    assert (bad.series, bad.series_index) == ("Bozuk Seri #abc", None)
    assert (empty.series, empty.series_index) == (None, None)
    assert parse_series_title("Robert Langdon #2") == ("Robert Langdon", 2)
    assert parse_series_title("Hizmetci #2.5") == ("Hizmetci", 2.5)
    assert parse_series_title("Bill Hodges") == ("Bill Hodges", None)
    assert parse_series_title("Bozuk #abc") == ("Bozuk #abc", None)
    assert parse_series_title("") == (None, None)
