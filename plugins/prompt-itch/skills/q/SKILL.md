---
name: q
description: Answer the question strictly by facts.
argument-hint: "[--full] <question>"
disable-model-invocation: true
---

# Answer by facts

Question: $ARGUMENTS

If the question starts with `--full`, write the full chat-message.
Else write the short chat-message.

- Answer exactly the question that is asked.
- Give only the facts and the logic steps that lead to the answer.
  Do not include any extra-additional relevant facts.
- In the question and the answer, use the terms of the domain.
  Do not name files, functions, variables or line numbers.
- Any assumptions, guesses or unchecked facts are not allowed.

## Short chat-message

```markdown
## Question

<the question in your words, as you understand it, in one sentence>

## Answer

<the direct answer in one sentence>

## Sources

1. <link or command that you used to check the facts>
2. <link or command that you used to check the facts>
```

## Full chat-message

```markdown
## Question

<the question in your words, as you understand it>

<!-- Keep each thing that the question asks about.
Split the question only into the parts that it names.
Give each part its own item, also a general part such as "how does it work".
If the question has one part, leave out this list and the part headings,
and put the facts directly under the direct answer. -->
1. <part 1 of the question>
2. <part 2 of the question>

## Answer

<the direct answer in one sentence>

### 1. <part 1 of the question>

<!-- Put each fact under the part of the question that it answers.
Mark each fact with the numbers of its sources.
Put a space between two numbers: [1] [2], not [1][2]. -->
- <fact or logic step> [1]
- <fact or logic step> [1] [2]

### 2. <part 2 of the question>

- <fact or logic step> [1]

## Sources

1. <link or command that you used to check the facts>
2. <link or command that you used to check the facts>
```
