# منصة الإعلانات (اسم مؤقت)

منصة بتساعد صاحب البزنس يفهم ليش عم يصرف على إعلانات ميتا وما في بيع. مبنية بـ Next.js وNode.js وMongoDB.

## أول مرة على جهازك

بدك [Node.js](https://nodejs.org) (نسخة LTS)، و[Git](https://git-scm.com)، و[VS Code](https://code.visualstudio.com).

1. بـ VS Code: `Ctrl+Shift+P` (أو `Cmd+Shift+P` عالماك)، اكتب `Git: Clone`، والصق رابط المستودع.
2. افتح المجلد، وبعدها Terminal ثم New Terminal:

   ```bash
   npm install
   ```

3. انسخ ملف `.env.example` وسمّي النسخة `.env.local`.

## كل مرة بدك تشتغل

بتيرمنال أول (خلّيه مفتوح):

```bash
npm run db
```

وبتيرمنال تاني:

```bash
npm run dev
```

وافتح http://localhost:3000. أول تشغيل لـ `npm run db` بينزّل MongoDB، فممكن ياخد كم دقيقة. ما في داعي تنصّبها لحالك.

## حفظ شغلك على GitHub

```bash
git switch main
git pull
git switch -c my-change      # فرع جديد باسم التعديل

# عدّل الملفات، وبعدين:
git add .
git commit -m "شو غيّرت"
git push -u origin my-change
```

وبعدها افتح Pull Request من GitHub.

## الأسرار

كلمات السر والمفاتيح بملف `.env.local` بس، وهاد الملف ما بينرفع على GitHub.

## للمطوّرين

قواعد المشروع بـ [CLAUDE.md](CLAUDE.md)، والخطة التقنية بـ [docs/PLAN.md](docs/PLAN.md).
