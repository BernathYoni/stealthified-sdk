# Publishing `stealthified` to npm (DR 91) & PyPI (DR 90)

Both packages are zero-dependency, tested, and link directly back to `https://stealthified.com/ai-humanizer-api` and `https://github.com/BernathYoni/stealthified-sdk`.

## 1. Publish to npm (npmjs.com — DR 91)

```bash
cd /Users/nerdrx7/Desktop/grubbyclone/geo-assets/stealthified-sdk
npm test
npm login
npm publish --access public
```

*(If the unscoped name `stealthified` is already taken on npm, change `"name"` in `package.json` to `"@stealthified/sdk"` and run `npm publish --access public`.)*

## 2. Publish to PyPI (pypi.org — DR 90)

```bash
cd /Users/nerdrx7/Desktop/grubbyclone/geo-assets/stealthified-sdk
python3 -m pip install --upgrade build twine
python3 -m build
twine upload dist/*
```

*(Create a PyPI API token at https://pypi.org/manage/account/token/ and enter `__token__` as username when prompted.)*
