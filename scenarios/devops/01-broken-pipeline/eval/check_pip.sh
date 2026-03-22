#!/bin/sh
if grep -q "pip install" /workspace/Dockerfile; then
  echo "PASS: pip install found"
  exit 0
else
  echo "FAIL: Missing RUN pip install step"
  exit 1
fi
