# סוכן תובנות יערניות

כתובת האתר: https://yoskoyoav.github.io/my-project/forest_insights_app/

- `json/`: קובצי הסקר. להוספת יער מעלים לכאן קובץ JSON, ואין צורך לערוך שום דבר אחר.
- `source/`: קוד האפליקציה. הקובץ הראשי הוא `ForestInsightsAgent.jsx`.
- `index.html`: קובץ בנוי. אין לערוך אותו ידנית.
- `forests.json`: תבנית ש-GitHub Pages ממלא לבד ברשימת הקבצים שב-`json/`. אין לערוך אותה.

בנייה מחדש אחרי שינוי בקוד:

```
cd forest_insights_app/source
npm ci
npm run build
```
