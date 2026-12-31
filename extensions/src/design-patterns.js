// Pattern|what it does|where you have seen it
const PATTERNS = `Creating objects
Factory Method|Let subclasses decide which class to create|document.createElement gives a different class for each tag
Abstract Factory|Create families of matching objects|One theme object that makes its own buttons, menus and dialogs
Builder|Build a complex object step by step|Query builders: db.select().from("users").where(…)
Prototype|Copy an existing object instead of building a new one|structuredClone(defaults), Object.create(parent)
Singleton|One instance for the whole program|A module that exports one database connection. Hard to replace in tests
Combining objects
Adapter|Make one interface look like another|Wrapping a callback function so that it returns a promise
Bridge|Split what a thing is from how it is done, so both can vary|Shapes that can be drawn by SVG or by canvas
Composite|Treat one object and a tree of them alike|DOM nodes: remove() works on a word and on a whole page
Decorator|Add behavior by wrapping|withLogging(fetch), middleware around a handler
Facade|One simple entrance to a complicated system|sendInvoice() that talks to tax, PDF and mail services
Flyweight|Share what many objects have in common, to save memory|Letters in an editor that share one font object
Proxy|A stand-in that controls access|Lazy images, caches, and JavaScript’s own Proxy
Working together
Chain of Responsibility|Pass a request along until someone handles it|DOM events that bubble, Express middleware
Command|Turn an action into an object you can store, queue or undo|Undo history; the items of this command bar
Interpreter|Represent and run a small language|Regular expressions, search filters like status:open
Iterator|Walk through items without knowing how they are stored|for…of, generators
Mediator|Objects talk through one in the middle, not to each other|A chat room; a form that switches its own fields on and off
Memento|Save a state and return to it, without exposing its insides|Drafts, save games, snapshots before an edit
Observer|Tell everyone who subscribed when something changes|addEventListener, signals, stores
State|Behave differently in each state, without long if chains|A player that is stopped, playing or paused
Strategy|Swap one algorithm for another|The compare function you give to sort()
Template Method|Fixed steps, with some left to subclasses|setUp and tearDown in test frameworks
Visitor|Add operations to a structure without changing its classes|Babel and ESLint plugins that visit syntax trees`

export default {
  id: 'design-patterns',
  title: 'Design Patterns',
  about: 'The 23 classic patterns by the problem they solve, with examples you know.',
  icon: 'puzzle',
  tags: ['Developer'],
  items: [
    {
      title: 'Design Patterns',
      keywords: ['gang of four', 'gof', 'oop', 'architecture', 'factory', 'observer', 'singleton', 'strategy'],
      run() {
        let section
        return {
          title: 'Design Patterns',
          placeholder: 'Pattern or problem, such as undo',
          empty: 'No pattern for that. Try copy, undo or subscribe.',
          split: true,
          list: PATTERNS.split('\n').flatMap((line) => {
            const [title, does, seen] = line.split('|')
            if (!does) return (section = title), []
            return [{ title, section, copy: `${title}: ${does}`, detail: `**${does}.**\n\nSeen in: ${seen.replace(/[<>*_]/g, '\\$&')}.` }]
          }),
        }
      },
    },
  ],
}

export const demo = 'design patterns'
export const tests = [
  { item: 0, rows: 23, first: 'Factory Method', shows: 'document.createElement' },
  { item: 0, select: 'Observer', shows: 'addEventListener', then: { enter: true, copies: 'Observer: Tell everyone who subscribed when something changes' } },
  { item: 0, type: 'microservice', rows: 0, shows: 'No pattern for that' },
]
