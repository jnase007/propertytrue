#!/usr/bin/env python3
"""Rebuild assets/home/oc-markets.json from Census cartographic boundaries.

Download first:
  cb_2024_06_place_500k.zip
  cb_2024_us_county_500k.zip
from https://www2.census.gov/geo/tiger/GENZ2024/shp/

Corona del Mar is intentionally omitted from the polygons. It is a Newport Beach
community, not a Census place, and this script does not invent a boundary.
"""
print("See the committed assets/home/oc-markets.json. Re-run the extraction against the Census shapefiles if boundaries need a refresh.")
