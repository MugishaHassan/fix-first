# Fix First

**Fix one mistake. Then see your grade.**

![Your test is back, and you have three seconds. What grade did you get? 8 out of 10. What did your teacher write? “Venus is the hottest. Which one is closest?” Then Amina's test: a code where the grade goes. She corrects one mistake on a phone, and the grade opens. Then she finds the other one.](pictures/6-three-seconds.gif)

It's easy to look at the grade and skip the comments. Fix First puts the grade last. On each paper, the teacher writes one comment, and four signs from a card of codes instead of the grade. The student types the code, corrects one mistake, says what went wrong in their own words, does one like it, and then the grade opens. It also works with only a blackboard.

It is a plain website: no accounts, no names, no server. After the first visit it works without internet.

**Try it: https://mugishahassan.github.io/fix-first/** Turn over a marked test for three seconds, then correct question 3 on Amina's. It takes about a minute. Or [watch the film](https://mugishahassan.github.io/fix-first/film/fix-first-demo.mp4) (73 seconds, no sound).

![Three phone screens. One: the student has typed what they wrote, $30, so the page shows the comment for that mistake. Two: the student says what went wrong in their own words. Three: a new question like it.](pictures/2-three-small-steps.png)

Each test has its own card of codes. The teacher finds the grade, goes across to the mistake worth fixing, and writes that code on the paper.

![On the paper: one comment, and the code N8H8 where the grade goes. The code comes from the card for this test.](pictures/4-one-card-for-the-teacher.png)

## No phones? A blackboard is enough

The teacher writes a number from a list where the grade goes: the answer to a new question plus 11 times the grade. For Amina that's 56 + 66 = 122. The new question is on the board: *An $80 bag is 30% off. What do you pay?*

She corrects her mistake, writes what went wrong, and does the new question. She takes her answer away from the number, 122 − 56 = 66, and two matching digits are her grade: 6. If she makes the old mistake, 72 is left, so she looks again. At the end of the lesson the answers go on the board, so everyone gets their grade.

![On the board: an $80 bag is 30% off, what do you pay? On the paper: 122. 122 minus 56 leaves 66, two matching digits, so the grade is 6. With the old mistake, 122 minus 50 leaves 72.](pictures/5-no-phones-needed.png)

`js/board.js` makes the board and the teacher's list for any test with number answers. Steps of 11 notice every single wrong digit, every pair of neighbouring digits swapped, and every slip of 1 to 10. In 6,000 lines for the board, the usual mistake never left a grade either (`node tests/measure.js board`). Another wrong answer can still leave something that looks like a grade, about 1 time in 11.

The number alone doesn't give the grade away. With 122 on her paper, Amina could have anything from 3 to 9, and a sensible guess at the price still leaves 5, 6 and 7. For a test out of 10, at least 4 grades are always possible. When an answer is too short to hide a grade, the board gets two or three new questions for it. Two students with the same question can still compare their numbers and see who did better.

## Where it stands

No school has used it yet. A small test with adults runs until December 28, 2026. Its rules are in [TEST-PLAN.md](TEST-PLAN.md), written before any invitation was sent.

## Run it on your own computer

```
python -m http.server 8000
```

Then visit http://localhost:8000.

## Pages

| Page | What it is for |
|---|---|
| `index.html` | Look at an ordinary test for three seconds, then try the idea on Amina's |
| `student.html` | Type a code, fix one mistake, see the grade, then look for the other mistakes |
| `teacher.html` | The code card, the test (paste it, one question on each line), the class link, and the board for classes without phones |
| `test.html` | A five-minute test: half get the grade first, half fix a mistake first |
| `collect.html` | Adds up the result codes from that test |

## How the code works

Four signs hold a grade, the question to fix and a check, mixed up with a key from the test's card. The next test gets a new card, so students can't learn what a code means. If one sign was read wrongly, the page suggests the code it probably was. Codes never use 0, O, 1 or I.

The right answers are stored scrambled in the class link. This stops a quick look. It would not stop a programmer.

`js/sums.js` works out plain calculations and simple equations, and writes new ones with new numbers. For a question in words, the teacher types the answer, and it looks for the calculation behind it. The teacher confirms. It never guesses an answer from words.

It also knows 14 usual mistakes, like taking the small digit from the big one. It suggests a comment for them, shows that comment only to students who made the mistake, tells a student who makes it again, and never uses a new question where the usual mistake would give the right answer. After two different tries it works out a first step, such as 503 − 200 = 303 for 503 − 278.

## Run the checks

```
node --test tests/*.test.js
node tests/measure.js codes
node tests/measure.js practice
node tests/measure.js words
```

The last three print the numbers in the write-up: wrongly copied codes, practice questions where the usual mistake would pass, and how often the page finds the right calculation. The last one reads 300 questions from [SVAMP](https://github.com/arkilpatel/SVAMP) (MIT) over the internet.

## Thanks

[lz-string](https://github.com/pieroxy/lz-string) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Typefaces Andika, Caveat and Patrick Hand (SIL Open Font License 1.1). Their notices are in [THIRD-PARTY.txt](THIRD-PARTY.txt).
