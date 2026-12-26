import numpy as np
import pytest

from core.selection.filters import Constraints, apply_constraints
from core.selection.indices import INDICES, rank_materials
from core.selection.report import csv_bytes, pdf_report, static_ashby_figure


@pytest.fixture
def ranked(df):
    return rank_materials(apply_constraints(df, Constraints(ranges={"strength": (200, None)})), INDICES["stiff_beam"])


def test_csv_has_header_and_rows(ranked):
    text = csv_bytes(ranked).decode("utf-8-sig").splitlines()
    assert text[0].startswith("rank,name") and len(text) == len(ranked) + 1


def test_pdf_is_valid(df, ranked):
    data = pdf_report(df, ranked, INDICES["stiff_beam"], Constraints(ranges={"strength": (200, None)}))
    assert data.startswith(b"%PDF") and len(data) > 5_000


def test_pdf_with_no_results_does_not_crash(df):
    empty = rank_materials(df.iloc[0:0], INDICES["stiff_beam"])
    assert pdf_report(df, empty, INDICES["stiff_beam"], Constraints()).startswith(b"%PDF")


def test_static_chart_is_loglog(df, ranked):
    ax = static_ashby_figure(df, ranked, INDICES["stiff_beam"]).axes[0]
    assert ax.get_xscale() == "log" and ax.get_yscale() == "log"
