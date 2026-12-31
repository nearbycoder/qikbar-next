const QUESTIONS = `Quick
What did you have for breakfast?
Which emoji do you use most?
Window seat or aisle seat?
What is the last photo you took?
Which song wakes you up best?
Tea, coffee or something else?
What is the best thing within your reach right now?
What was the last thing you learned by accident?
At work
What was your very first job?
Which tool could you not work without?
What is a small thing that made this week better?
What would you automate if it took no effort?
Which skill are you glad you learned early?
What does your ideal first hour of work look like?
What is the best advice a colleague gave you?
What do people often get wrong about your job?
Just for fun
Which food would you defend in court?
What would your ship be called?
Which animal would make the best manager?
What would you do with a free Tuesday every week?
Which fictional place would you move to?
What is your most useless talent?
If this team were a band, what would you play?
What would you put in a museum about this year?
Which sound could you happily never hear again?
Getting to know you
Where did you grow up, and what is it known for?
What do you like to do that people don’t expect?
Which book or film changed how you see something?
What are you looking forward to?
Who taught you something you still use?
What would you tell yourself of ten years ago?
Which place would you go back to tomorrow?
What is a tradition you want to keep?
What is something you changed your mind about?`

export default {
  id: 'icebreakers',
  title: 'Icebreaker Questions',
  about: 'Questions to start a meeting, a class or a dinner, by mood.',
  icon: 'chat',
  tags: ['Fun'],
  items: [
    {
      title: 'Find an Icebreaker Question',
      keywords: ['meeting', 'team', 'warm-up', 'conversation', 'starter', 'small talk'],
      run() {
        let section
        const list = QUESTIONS.split('\n').flatMap((title) => (title.endsWith('?') ? { section, title, icon: 'chat', copy: title } : ((section = title), [])))
        const lucky = list[Math.floor(Math.random() * list.length)]
        return {
          title: 'Icebreakers',
          placeholder: 'Topic or mood',
          empty: 'No question about that. Try work, food or fun',
          list: [{ ...lucky, id: 'pick', section: 'Picked for you' }, ...list],
        }
      },
    },
  ],
}

export const demo = 'icebreaker question'
export const tests = [
  { item: 0, rows: 35, shows: ['Picked for you', 'Getting to know you', 'Which emoji do you use most?'], then: { pick: 'Tea, coffee', copies: 'Tea, coffee or something else?' } },
  { item: 0, type: 'at work', min: 8, shows: 'What was your very first job?' },
  { item: 0, type: 'quantum', rows: 0, shows: 'No question about that' },
]
