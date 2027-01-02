import tomllib
from pathlib import Path

import lore


def test_version_matches_pyproject() -> None:
    # One version, set in pyproject.toml; lore.__version__ must agree with it.
    pyproject = tomllib.loads((Path(__file__).parent.parent / "pyproject.toml").read_text())
    assert lore.__version__ == pyproject["project"]["version"]


def test_version_is_1_2_3() -> None:
    assert lore.__version__ == "1.2.3"
