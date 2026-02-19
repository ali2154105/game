@echo off
REM For lawful use only. Do not use for impersonation or phishing.
setlocal
if not exist .env (
  copy .env.example .env >nul
  echo Created .env from .env.example. Please edit ADMIN_USER and ADMIN_PASS.
)
node server.js
