# Fix First

**You remember your last grade. What did the teacher write? Fix First makes the grade wait: fix one mistake, say what went wrong, do one like it, and it opens.**

![Your test is back, and you have three seconds. What grade did you get? 8 out of 10. What did your teacher write? “Venus is the hottest. Which one is closest?” Then Amina's test: a code where the grade goes. She fixes one mistake, writes one line on her paper, and the grade opens. Then she finds the other mistake.](pictures/6-three-seconds.gif)

**You get three seconds with a marked test. Do you catch the grade? And the comment?** [Turn it over yourself](https://mugishahassan.github.io/fix-first/), or try it on a friend. I made that paper up to show the problem: the grade is hard to miss, and the comment is easy to miss.

## Inspiration

You get a test back. You look at the number. You put the paper in your bag.

The comment was the part that could help you. But there are signs that the grade gets in the way.

- When university students could see their grade online without opening the comments, [42% of the comments were never opened](https://doi.org/10.1111/bjet.12752). When the grade was inside the comments, it was 17%.
- In a classic study of twelve fifth and sixth grade classes, [interest and performance were highest](https://doi.org/10.1111/j.2044-8279.1988.tb00874.x) after comments alone, with no grade at all. Comments with a grade did about as badly as a grade by itself.

Schools still need grades. **So what if the grade had to wait?**

## What it does

Question 3 on Amina's test: *A $50 bag is 20% off. What do you pay?* She wrote $30. Her teacher marks that one mistake and writes, "You took off $20. Take off 20%." Where the grade goes, the teacher writes a code: **N8H8**.

Amina opens the test's link on any phone and types the code. It opens question 3, not her grade.

![Three phone screens. One: she has typed that she wrote $30, so the page shows the comment for that mistake, and she corrects it to 40. Two: she says what went wrong in her own words. Three: an $80 bag is 30% off, and she types 56.](pictures/2-three-small-steps.png)

1. **She corrects it.** She types her old answer first. The page knows the usual mistake, and the steps on the way, like taking off $10. For anything else, it sends her to the red comment on her paper.
2. **She says what went wrong,** in her own words or starting from an idea on the page. The page can't judge her words, so her teacher reads them. Across [64 research reports](https://doi.org/10.1007/s10648-018-9434-x), people who were asked to explain things to themselves learned more on average.
3. **She does one like it,** with new numbers, so a friend can't just pass on the old answer.
4. **She writes one line on her paper:** ★ 7LM: I thought 20% means $20.

Now her grade opens: 6 out of 10.

![Three phone screens. One: the line to write on the paper, a star, the signs 7LM and “I thought 20% means $20”. Two: the grade opens, 6 out of 10. Three: the teacher types N8H8 7LM, and the page says the star is real and shows the $80 bag question.](pictures/3-then-the-grade-opens.png)

**The star can be checked.** The signs 7LM belong to her code and her new question. If a teacher doubts a star, the page shows which question was solved with it. [Check Amina's star](https://mugishahassan.github.io/fix-first/teacher.html#star=N8H87LM).

**Nobody is locked out.** After two different tries, a stuck student can say what is hard, and the grade opens anyway. The star stays open, and the last two tries stand beside it: ☆ 45, 44: I don't know how to start. So the teacher can see what the student was thinking, or that it was only a guess.

**Then she finds her other mistake.** She types the rest of her answers, and the page shows which one isn't right. This comes after the grade on purpose. Otherwise the students with the most mistakes would wait the longest.

[Correct Amina's test yourself](https://mugishahassan.github.io/fix-first/#demo) in a minute, [watch the film](https://mugishahassan.github.io/fix-first/film/fix-first-demo.mp4) (93 seconds), or [read the code](https://github.com/MugishaHassan/fix-first).

### No phones in class? Use the blackboard

By early 2026, [58% of the world's education systems](https://unesdoc.unesco.org/ark:/48223/pf0000399897) restricted phones in schools. So instead of a code, the teacher can write a number, **122**, and put a new question on the board.

![On the board: an $80 bag is 30% off, what do you pay? On Amina's paper: 122. She takes her answer away, 122 minus 56, and 66 is left. Two matching digits, so her grade is 6. With the old mistake, 122 minus 50 leaves 72.](pictures/5-no-phones-needed.png)

Amina's new question is an $80 bag at 30% off. She gets 56 and takes it away on her paper: 122 − 56 = **66**. Two matching digits, so her grade is 6. If she takes off $30 instead, she gets 50, and 72 is left. The digits don't match, so she looks again.

This is the easy case. A small answer, like 5, can't hide the grade, so then the class does two or three new questions and writes the answers side by side. When a test has more than 10 points, the student divides what's left by 11.

The teacher's page writes the new questions and the list of numbers. At the end of the lesson the answers go up, so everyone gets their grade. [See the board for Amina's test](https://mugishahassan.github.io/fix-first/teacher.html#board-part).

### What it asks of the teacher

![Each paper gets one comment and one code. The code comes from a printed card: find the grade, 6, go across to question 3, and copy N8H8. The next test gets a new card.](pictures/4-one-card-for-the-teacher.png)

- **For each test:** paste the questions. The page works out plain calculations like 48 − 19, and suggests a comment for the usual mistake. For a question in words, type the answer. Then print the card of codes.
- **For each paper:** mark one mistake, write one comment and copy one code. Leave the other wrong answers unmarked and keep the points in your mark book, because students could add them up. After the grade, the page helps them find the rest. A paper with nothing to fix gets a code that opens the grade at once.
- **Afterwards:** walk round and read the lines, open stars first. The page has already checked the answers. With the board, look at the subtraction on the paper.

In Uganda, where I live, government secondary schools have [75 students for every classroom](https://www.education.go.ug/wp-content/uploads/2026/01/UGANDAS-EDUCATION-STATISTICAL-ABSTRACT_2025.pdf). That's why Fix First asks for one good comment on each paper. It needs no accounts and no names, and after the first visit it works without internet.

### What is different

Some teachers already hold grades back for a day, or ask for corrections. But a day's wait doesn't make anyone correct a mistake, and corrections need marking again. Here the grade waits until the student has corrected the mistake or tried twice, and the answer is checked at once.

The closest idea I found is [a master's course in Glasgow](https://doi.org/10.1080/02602938.2015.1030588), where students wrote about their feedback and one year's grades were held back too. I searched for one day, so I don't claim to be first.

## How I built it

It's a website with no server and no accounts. I used plain JavaScript, HTML and CSS, so it opens on any phone with a browser.

- **The code** holds the grade, the question to fix and a check for copying mistakes, all mixed up. Each test gets a new card, so students can't learn what a code means.
- **The sums** come from a part that works out the teacher's question, knows 14 usual mistakes, and writes a new question with new numbers.
- **The board** uses steps of 11. That's why, on a test out of 10, a right answer leaves two matching digits.

I also used lz-string, qrcode-generator, and the typefaces Andika, Caveat and Patrick Hand.

## Challenges I ran into

- **Students could get locked out.** In an early version, a student who couldn't fix the mistake might never see the grade. Now two different tries are enough.
- **It asked too much of teachers.** The first version needed too much typing. Now they paste the questions and copy one short code onto each paper.
- **Codes could spell rude words.** So I took out all the vowels.
- **Phones aren't allowed in many schools.** So I made the blackboard version, where the right answer is the key.

### What it can't do

- It checks numbers, fractions and short words, not essays.
- Students with the same code have the same grade, so the first to finish could tell the others. Printing two codes for each grade makes that rarer.
- A star shows that someone solved that question, not who did. A friend with the same code can lend one, but then two papers show the same signs. Made-up signs pass about 1 time in 30. Stars for the other mistakes have no signs.
- On the board, a friend can pass on the answer, and two students with the same question can see who did better. About 1 wrong answer in 11 also leaves matching digits, so a guess can show a wrong grade.
- No school has used it yet, and I haven't timed a real teacher.

## Accomplishments that I'm proud of

These are the parts I could check without students:

- I miscopied codes in 42,336 ways. 71 of them, about 1 in 600, opened a wrong grade.
- In 6,400 new questions of 16 kinds, the usual mistake never gave the right answer.
- For 300 word problems from a public collection, kept apart from the ones I had tuned it on, the page found the right calculation first for 283.

## Does it work?

**I don't know yet if students learn more.** [A different Scottish study, from 2021,](https://doi.org/10.1177/1475725721999958) comes closest to an answer. One year's students got their comments first and their grades later, and their next report rose by 1.4 points on a 23-point scale. The year before got both together, with no such rise. Those were different students, at a university, so it's a hint, not proof.

**So far, one student has gone through it,** on December 28, in the first year of secondary school. They had left one question empty on paper, so no real wrong answer has been corrected with it yet. On the page they got that question right, and then a new one like it, both on the first try, in about two minutes. Asked about next time, they didn't mind whether they fix first or see their grade at once. A teacher I showed it to liked it, and about five friends, aged 17 to 23, got through an earlier version of the example without getting stuck. That tells me the page works, not that anyone learns more.

**Two counts with adults were still open when I sent this in,** so there's no result here yet. In one, half see their grade at once, and half fix a mistake first. The second half has to practise and the first half may skip it, so even a win can't show that waiting for the grade is what helped. The other counts what people catch in the three-second look. I wrote [the rules for both](TEST-PLAN.md) before any result came in.

## What I learned

- **Waiting isn't enough.** Hiding the grade doesn't make anyone correct a mistake. There has to be one small thing to do, and an answer at once.
- **A stuck student needs a way out,** and the teacher needs to see who took it.
- **A page that works isn't proof that students learn.** That needs a fair comparison in real classes.

## What's next for Fix First

**A school pilot,** to find out if students learn more: two teachers, two classes each, one term. In one class the grade waits for the correction. In the other, the same correction is only asked for. After the first test they swap. I'll change Fix First or stop if:

- making the grade wait gets fewer than 10 extra students in every 100 to finish a correction
- on the next test, the corrected mistakes come back almost as often as in the other class (less than 10 in 100 fewer)
- marking takes over 15 seconds a paper more than usual, which is 19 minutes for 75 papers
- over 3 papers in 10 come back with an open star
- more students say that getting the test back felt worse than say it felt better

<!-- Below this line: how it is made. The text above is the same as in the contest entry. -->
---

# For people who read the code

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

Three more signs follow the star on the paper. They hold which new question the student got, one of 800 draws, and a check that fits only that code on that test. So the teacher's page can show the question again, without a server. The 800 draws don't make 800 different questions: a plain subtraction like 48 − 19 gets 563, Amina's bag gets 11, and 0.3 × 0.2 gets 4. Of all possible signs, 1 in 30 passes. `FF.star` and `FF.readStar` in `js/core.js` do this.

`js/sums.js` works out plain calculations and simple equations, and writes new ones with new numbers. For a question in words, the teacher types the answer, and it looks for the calculation behind it. The teacher confirms. It never guesses an answer from words.

It also knows 14 usual mistakes, like taking the small digit from the big one. It suggests a comment for them, shows that comment only to students who made the mistake, tells a student who makes it again, and never uses a new question where the usual mistake would give the right answer. After two different tries it works out a first step, such as 503 − 200 = 303 for 503 − 278.

## How the board works

`js/board.js` makes the board and the teacher's list for any test with number answers. Steps of 11 notice every single wrong digit, every pair of neighbouring digits swapped, and every slip of 1 to 10. In 6,000 lines for the board, the usual mistake never left a grade either (`node tests/measure.js board`). Another wrong answer can still leave something that looks like a grade, about 1 time in 11.

The number alone doesn't give the grade away. With 122 on her paper, Amina could have anything from 3 to 9, and a sensible guess at the price still leaves 5, 6 and 7. For a test out of 10, at least 4 grades are always possible. When an answer is too short to hide a grade, the board gets two or three new questions for it. Two students with the same question can still compare their numbers and see who did better.

## Run the checks

```
node --test tests/*.test.js
node tests/measure.js codes
node tests/measure.js practice
node tests/measure.js words
```

The last three print the numbers in the write-up: wrongly copied codes, practice questions where the usual mistake would pass, and how often the page finds the right calculation. The last one reads 300 questions from [SVAMP](https://github.com/arkilpatel/SVAMP) (MIT) over the internet.

## Thanks

[lz-string](https://github.com/pieroxy/lz-string) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Typefaces Andika, Caveat and Patrick Hand (SIL Open Font License 1.1). The voice in the film is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). Their notices are in [THIRD-PARTY.txt](THIRD-PARTY.txt).
