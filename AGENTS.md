# Project architecture rules

- Initialize whole-site translation once in `TranslationProvider` and place its reusable selector in each page header so choices persist across routes.