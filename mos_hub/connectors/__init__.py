"""
Connector factory — picks the data provider from MOH_MODE.

  MOH_MODE=mock   (default) -> MockProvider  (synthetic, zero clusters needed)
  MOH_MODE=live             -> LiveProvider  (federates OCP/Prometheus/Loki/Alertmanager,
                                              degrades to mock per-call on error)
"""

import os
from .mock import MockProvider


def get_provider(settings_loader=None):
    mode = os.environ.get("MOH_MODE", "mock").strip().lower()
    if mode == "live":
        from .live import LiveProvider
        return LiveProvider(settings_loader or (lambda: {}))
    return MockProvider()
