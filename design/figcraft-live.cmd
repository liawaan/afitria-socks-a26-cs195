@echo off
title FigCraft (agent) - A26-CS195
"C:\Program Files\ArtCraft\FigCraft\figcraft.exe" --control 7979 ^
  --automation-read-root "C:/Users/XMR/Documents/antigravity/afitria-socks-a26-cs195/design" ^
  --automation-write-root "C:/Users/XMR/Documents/antigravity/afitria-socks-a26-cs195/design"
if errorlevel 1 pause
