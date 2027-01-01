set -eu
mkdir -p screenshots
sed 's|</body>|<script src="test/browser.js"></script></body>|' index.html > checks.html
for width in 390 1440; do
  google-chrome --headless --disable-gpu --window-size=$width,920 --dump-dom "file://$PWD/checks.html" > checks.out
  grep -q 'data-verified="yes"' checks.out
  google-chrome --headless --disable-gpu --window-size=$width,920 --screenshot="$PWD/screenshots/$width.png" "file://$PWD/index.html"
done
