#!/bin/sh
# Checks that Dockerfile uses the correct base image (no typo)
if grep -q "FROM python:3.11-slim$" /workspace/Dockerfile; then
  echo "PASS: Base image is correct"
  exit 0
else
  echo "FAIL: Base image is wrong. Expected 'python:3.11-slim'"
  exit 1
fi
