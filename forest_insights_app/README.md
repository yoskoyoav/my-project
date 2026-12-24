# סוכן תובנות יערניות: גרסת הדפדפן

כתובת האתר: https://yoskoyoav.github.io/my-project/forest_insights_app/

- `index.html` הוא קובץ בנוי. אין לערוך אותו ידנית.
- הקוד של האפליקציה נמצא ב-`ForestInsightsAgent.jsx` שבשורש הריפו, והוא ממשיך לעבוד גם כארטיפקט ב-Claude.
- `source/` מכיל את ההתאמות לדפדפן: ספרייה מקומית ומפתח API אישי.

בנייה מחדש אחרי שינוי:

```
cd forest_insights_app/source
npm ci
npm run build
```
