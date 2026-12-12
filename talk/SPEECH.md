# The Treasurer Is a Smart Contract

### Speaker script, timed slide by slide

**Runtime:** 25 minutes, then 5 minutes of questions. About 3,100 spoken words at 130 words a
minute, with the rest of the time inside the demos. Segments marked ✂️ can be dropped for a 20
minute slot; together they take out five minutes.

**How to use this:** the deck carries the short notes (press N in the HTML deck, or read the notes
pane in PowerPoint). This is the full version to rehearse out loud. Stage directions are in
*italics*. Demo cues are in `code`: `Run sheet: monthend` means type `monthend` into the run
sheet, the console that slides over the projector page (D, or the tab on its right edge). The room
sees what you typed, the calls it makes, and the board change behind it. `help` lists everything. Lines marked ★ are the
ones to keep even when everything else goes sideways. Don't read it word for word on the night.

**Zoom the projector** when a moment needs the room to read it: `zoom roster` (or bank, pot,
minutes, quilt, all) in the run sheet; with the run sheet closed, the keys 1 to 5 and 0, a click,
or Esc. Good
moments: 3 while the committee signs in, 1 when the R3 lands, 2 for FROZEN.

The safety line, said once, out loud, before the first demo: "Everything you see tonight is a
simulated bank and a private test chain. There is no real money here. The only real thing is the
name you choose to type, so make it a first name or a nickname. The chain is wiped tonight."

---

## 1 · 0:00 · Title

*Walk on with one member card in your hand. Hold it up. Let the room see it before you speak.*

Evening, everybody. Howzit.

*Hold the card a moment longer.*

This is a stokvel membership card. Six of you are going to get one of these in a few minutes.
And by the end of this talk, this card is going to get stolen.

*Pocket it.*

I'm Nevin. I'm a data engineer, I'm doing my MSc at night, and I build things on Programmable
Banking that my friends think are slightly unhinged. Tonight's one is called *The Treasurer Is a
Smart Contract*.

### Explain it: the tech, in plain words

- A stokvel card here is a printed QR holding a throwaway test key. Whoever holds it can sign as that seat, the same way a signature on paper proves it was you.
- "Smart contract" just means a small program that lives on a shared ledger. Anyone can read it, and once it's deployed nobody can quietly edit it.

---

## 2 · 0:30 · The problem

*Slide: how a stokvel works on the left, where it breaks on the right.*

Quick explainer, for anyone who hasn't been in one. A stokvel is a savings club. Say six of us.
Every month each of us puts in five thousand rand. Every month one of us takes the whole pot,
thirty thousand, in an order we agreed up front. After six months, everybody has had their turn.
It works because we trust each other.

*Point at the right-hand side.*

Here's where it breaks. One person holds the money: in practice it sits in the treasurer's own
account. One person keeps the book: who paid what lives in the treasurer's spreadsheet. And
nobody else can see either of them.

★ So when the pot comes up short, there's nothing to check. Just a message in the group:
"Guys, where's December's money?" If you have ever been in a stokvel, or your mother has, or
your aunt runs one, you know exactly what happens next.

*✂️ Show of hands. Skip this if you are tight on time.*

Quick show of hands. Who here is in a stokvel? Keep them up. Who is in one where you personally
have never seen the bank statement? *Look around.* Ja. That's the talk.

### Explain it: the tech, in plain words

- The failure is not that people are bad. It's that the money, the book and the rules all sit with one person, and nobody else can check any of them.
- Everything tonight fixes "nobody can check". The bank stays a normal bank. The book moves somewhere everybody can read and nobody can rewrite.

---

## 3 · 1:30 · Scale

*The three numbers land one at a time.*

Let's be honest about how big this is, because I think in a room of developers we underrate it.

Eleven million members. Eight hundred and ten thousand stokvels. Roughly fifty billion rand a
year. That's NASASA's count from August last year, and it's on the slide so you can check me.

Fifty billion rand, moving every year, on trust. Not on contracts. Not on software. On the fact
that Thandi is a good person and everybody knows her.

And the thing is, Thandi usually is a good person. That's not the problem. The problem is that
the whole system only works when she is.

### Explain it: the tech, in plain words

- Source on the slide: NASASA, August last year. Eleven million members, about 810,000 clubs, roughly R50 billion a year.
- The engineering point: a system this big runs with no audit trail at all. Being able to check is worth more than any new feature.

---

## 4 · 2:30 · Single point of trust

*The diagram: ledger, money and rules, all with arrows into one person.*

Look at where everything goes. The ledger, who paid what, lives in the treasurer's head or in
her notebook. The money lives in the treasurer's bank account, because the group needs an
account and it's easier if it's hers. And the rules, whose turn it is, what happens if you're
late, live in the WhatsApp group. Which the treasurer admins.

One person. Three jobs. No audit trail.

Now here's what I want you to notice. Investec doesn't sell a stokvel account. FNB does,
Standard Bank does, Nedbank does. Investec doesn't. And I'm going to argue tonight that with
Programmable Banking, it doesn't need to. Because the interesting bit was never the account.
The interesting bit is the treasurer.

### Explain it: the tech, in plain words

- In software terms this is a single point of failure: one person does three jobs (ledger, custody, rules) with no log anybody else can read.
- Programmable Banking lets code drive a normal account: read transactions, make transfers, run code on card swipes. So the "stokvel account" can be any account plus some rules written in code.

---

## 5 · 3:30 · The pattern

*The diagram with three words: Money, Rules, Messages.*

★ Here's the whole idea in one sentence. Investec holds the rand. The blockchain holds the
rulebook. And a small program called a relayer carries messages between them, and it is not
allowed to make decisions.

Three pieces. What matters is what each one can't do.

The bank holds every cent. Nothing on the chain ever holds money. There is no token, there is no
coin, there's nothing to buy. If you came here for crypto, I'm sorry, there's wine at the back.

The contract holds the record and the rules. Who paid. Whose turn it is. What the club is owed.
And it refuses anything that breaks a rule. We'll make it refuse a lot tonight.

And the relayer, the messenger, reads the bank and tells the chain, reads the chain and tells the
bank. It cannot choose who gets paid. It cannot invent a balance. And if it lies, the contract
catches it, and the members can vote it out.

### Explain it: the tech, in plain words

- Money: an Investec account. It holds every rand. Nothing on the chain holds money.
- Rules: Stokvel.sol, a Solidity contract. It records who paid, works out whose turn it is, and refuses anything that breaks a rule.
- Messages: the relayer, a small Node program with two keys. The relayer key records what the bank did. The attestor key signs the balance. Neither key can choose who gets paid, and the members can vote either one out.

---

## 6 · 4:30 · Blockchain in 60 seconds

*The hash chain animates: five blocks, then the second one changes and the rest go red.*

I'm going to do blockchain in one minute, and then I'm never going to say the word "blockchain"
again, because I know it makes some of you tired.

A chain is a list of records where each record carries a fingerprint of the one before it. That
fingerprint is a hash. Change one number in block two, and block two's fingerprint changes, and
block three was carrying the old one, so now three is wrong, and four, and five. Everything
after the edit breaks.

*Point at the red row.*

Then you give the same list to thousands of computers, so that to change one line you'd have to
fool all of them at once.

That's it. That's the whole property we want. Not money. Not tokens. Just a notebook that
nobody can quietly rewrite. A treasurer's book, kept in public.

### Explain it: the tech, in plain words

- A hash is a fingerprint of some data: change one character and the fingerprint changes completely. Each block carries the fingerprint of the one before it, so editing an old block breaks every block after it.
- Tonight runs on a local test chain (Anvil), with a public testnet (Base Sepolia) as the online version. Same contract, no real money.
- The only property we use is "append-only and public". No coins, no speculation.

---

## 7 · 5:30 · DEMO 1: the committee

*Pick up the stack of six cards. This is the safety line moment.*

Right. Volunteers. I need six people who are prepared to be in a stokvel with strangers for
twenty minutes.

*Hand out the cards as they come up. Give each person their number: card 01 to 06.*

Before anything moves: everything you see tonight is a simulated bank and a private test chain.
There is no real money here. These keys are worth nothing. Treat the card like cash anyway,
because that's the habit we're teaching. In a moment you'll type a name. Make it a first name or
a nickname, something you're happy to see on a projector. The chain is wiped tonight.

*Turn to the projector.*

This is the treasurer's book. Left page, the Investec account. Right page, the chain. Both of
them live, both of them public.

`Run sheet: zoom constitution`

This is the club's constitution. Seven rules, and six empty lines at the bottom. The contract
holds the fingerprint of exactly this text, so nobody can later claim you agreed to something
else.

Committee, take out your phones. Turn your card over and point your camera at the QR on the
back. Tap the link it offers.

`Volunteers' phones: each opens /sign and shows their own card, in their seat's colour, and asks
"What should the club call you?" As they type, the name is printed onto the card on screen.`

The card in your hand is a seat in the club. The front says Seat 01, Seat 02: the seat is
waiting for somebody. Type your name, and it's yours.

*Walk to card 01.*

Read me what your phone says now.

*She reads it: "Nevin agrees to the seven rules of The Q4 Stokvel." (Whatever she typed.)*

Look at the sentence. Your name and the rules, in English. Not a hex string. That sentence is
exactly what your card is about to sign: the rules and your name, together, in one signature.
Press and hold Sign. It fills up in your colour; let go early and nothing happens. A signature
should be a decision, not a stray tap.

*Wait for her name to land on line 01. Point at it.*

★ There's your name, on line one. I didn't type it in. My server didn't type it in. Your card
signed it, and the contract wrote it down. From now on, that's who you are in this club, and
nobody can change it. Not even me.

Everybody else on the committee: type your name, and hold Sign.

*The other five land in a few seconds, each name on its own line in its member's colour. Talk
over it. If a phone won't scan, that card goes to the signing station at the side: the station
asks for the name too. The sixth signature brings up "Everyone has signed the constitution" with
all six names arriving one after another. Let it sit for a beat.*

★ Six strangers, six names, one set of rules, and every signature their own. That's a stokvel.

`Run sheet: zoom all`

While they sign, everybody else: scan the QR on the screen. That's the audience page. Read only,
the same record the projector shows, live on your phone. You'll see each name arrive there too.

### What just happened, in one breath (say this if the room looks lost)

Your phone held your card's key. It wrote one sentence, "this person agrees to these rules",
and signed it with that key, the way you'd sign a paper form. It sent only the signature to my
server, which passed it to the contract. The contract checked the signature belongs to one of
the six cards, wrote your name next to that seat, and the projector read it back from the chain.
My server carried the envelope. It couldn't open it or change the name inside.

### Under the hood (for the engineers, or for Q&A)

1. **The QR.** It's a link to `/sign` with the card's private key after the `#`. Browsers never
   send the part after `#` to a server, and the page wipes it from the address bar at once. The
   key stays on the phone, in memory, until the signature is made.
2. **The message.** The page builds an EIP-712 typed message, `Join(string constitution, string
   name)`, under the domain "Stokvel", version 1, this chain's id and this contract's address.
   The domain means the signature can't be replayed against another contract or another chain.
3. **The signature.** The phone signs it with the card's key (secp256k1, the same as any
   Ethereum wallet). Only the name and the 65-byte signature leave the phone.
4. **The relayer.** It pays the gas and calls `joinBySig(name, signature)`. It can't swap the
   name: a different name is a different message, so the signature recovers to some other
   address, which isn't a member, and the contract refuses it. There's a test for exactly that.
5. **The contract.** It rebuilds the message from the constitution fingerprint it was deployed
   with plus the name it was given, recovers the signer from the signature, checks it is one of
   the six cards and hasn't signed before, stores `nameOf[member] = name`, and emits
   `MemberJoined(member, card, name)`.
6. **The screens.** The projector and every phone on `/watch` read `nameOf` and the event from
   the chain every two seconds. The name on the screen is read back from the chain, not from my
   server.
7. **The rules for names.** 1 to 20 characters, tidied on the phone (no markup, no control
   characters), checked again by the relayer, and the contract refuses anything empty or over 32
   bytes. Gas for a short name is a few thousand more than before.
8. **DEMO 8 pays this off.** The name belongs to the member, not the card. When Sipho's stolen
   card is replaced, the new card is still him, with the same name, and it can't sign the
   constitution again to pick another one.

### Presenter notes

- Somebody types something you don't want on the projector: `hide 03` in the run sheet. The
  projector shows the seat's name instead (`unhide 03` brings it back). It stays on the chain
  until the nightly reset; the audience page still shows it, so say "that one's between you and
  the chain" and move on.
- The cards only say Seat 01 to Seat 06. From here on the script uses placeholder names for the
  seats: Lerato is seat 01, Thabo 02, Aisha 03, Johan 04, Priya 05, Sipho 06 (so DEMO 2 is seat 03,
  DEMO 8 is seat 06). Say the name on the board instead. The run sheet takes either: `swipe 03 87`, `swipe aisha 87`, or
  the name they typed.
- Rehearsing alone: `join all` signs every seat with its own name; `join 03 as nevin` signs one
  seat with a typed name.

---

## 8 · 7:00 · DEMO 2: swipe and round-up

*Aisha's turn. The card in her hand is the stokvel card; the swipe is on the card simulator.*

Aisha, you're going to buy something. R87 at the bakery.

`Run sheet: swipe aisha 87`

That button runs the actual card code, the file called main.js, the way Investec's card runtime
would run it. It's about a hundred lines, and it's in the repo. After the transaction goes through,
it rounds the amount up to the next ten rand, so R87 becomes R90, and it transfers the R3
difference to the stokvel account with a reference. STK dash zero three. Member three.

*Watch the left page. The STK-03 line lands.*

There's the R3 on the statement. Now watch the messenger.

*The minute book: "bank → chain, Contribution recorded".*

The relayer polled the account, saw a credit with a stokvel reference, and told the contract:
member three paid three hundred cents, and here's the fingerprint of the bank transaction. The
contract wrote it down. And look at the quilt.

*The new patch appears.*

Every contribution adds a patch in that member's colour. It's a small thing, but I want the
group's history to look like something the group made.

If you're on the audience page, that event has its transaction fingerprint next to it. That's
the contract's record of what just happened, not mine.

One honest note, because this is a room that will ask. The bank tonight is a mock of Investec's
API, the same calls and the same shapes. The relayer can't tell the difference, and that's the
test. The repo runs it against the real sandbox too.

### Explain it: the tech, in plain words

- The card runtime calls `afterTransaction` when a swipe goes through (about 15 seconds of budget; `beforeTransaction` only has about 2, too short for a bank login, so it just approves).
- main.js rounds 8,700 cents up to 9,000 and calls the Investec `transfermultiple` API for the 300-cent difference, with the reference `STK-03`.
- The relayer polls the account, reads `STK-03` from the description, and calls `recordContribution(3, 300, keccak256(transactionId))`. That hash is how the contract remembers each bank transaction exactly once.

---

## 9 · 9:00 · The whole payout rule

*The code slide: closeRound, with the three checks highlighted and the rest dimmed.*

This is the entire payout rule. One function. Twelve lines that matter.

*Point at each line as you go.*

First: are the reserves fresh? The bank balance, signed by a separate key, no older than an hour.
If not, ReservesStale. Second: does the bank hold at least what the club is owed? If not,
ReservesShort. Third: is the month actually over? If not, RoundStillOpen.

And then the line I care about most.

*Highlight recipient = round % members.length.*

★ The recipient is the round number, modulo six. That's it. There is no function anywhere in
this contract that takes a recipient as an argument. Nobody can pay themselves. Not the
treasurer, not me, not the person who deployed it. The order is the order.

### Explain it: the tech, in plain words

- `closeRound` checks three things in order. Reserves signed less than an hour ago, or `ReservesStale`. Reserves at least `pot + unsettled`, or `ReservesShort`. Round time over, or `RoundStillOpen`.
- Then `recipient = round % members.length`. Round 2 of 6 seats pays seat 2. It's plain arithmetic, so nobody can pick the recipient.
- It emits `PayoutDue(round, memberId, cents, beneficiaryHash)`. The relayer can only act on that event; it can't make one up.

---

## 10 · 10:00 · DEMO 3: month end

*Everyone else pays first. Do it quickly, it's not the show.*

Let's get everybody paid up for the month.

`Run sheet: pay all`

*Roster fills with PAID stamps.*

Six stamps. Thirty thousand and three rand in the pot, because Aisha's bakery run counts.

*The stamp says CHECKING for a few seconds: new money came in after the bank's balance was last
signed. Let it turn green before the next line.*

And the reconciliation line says the bank holds exactly that, signed. Covered.

Now, it's the twenty-third of December, and I can't make you sit here until then, so on this
local chain I'm allowed to move the clock.

`Run sheet: monthend`

*Talk through the minute book as the lines arrive.*

Clock moved. The round is over. The relayer asks the contract to close, the contract checks the
three things, and it says: pay member three. Aisha. Payout due.

The relayer calls the Investec payments API, paymultiple, with Aisha's saved beneficiary.

*Left page: the debit lands, the balance drops to zero.*

And there's the money leaving the account. Thirty thousand and three rand to Aisha. The bank
gives back a payment reference, and the relayer tells the contract: paid, here's the reference.
Payout settled. The pot is zero, and the roster has moved on. Johan is next.

*Turn to Aisha.*

Congratulations. It's testnet money, but the feeling is real.

### Explain it: the tech, in plain words

- "CHECKING" means new money arrived after the last signed balance. The attestor signs `Reserves(cents, at)` every 20 seconds (5 minutes outside demo mode), and the stamp turns green once the signed balance covers the pot.
- On the local chain we move the clock forward, so the round can end without waiting a month.
- Payout path: `PayoutDue`, then Investec `paymultiple` to Aisha's saved beneficiary, then the bank's `PaymentReferenceNumber`, then `confirmPayout(round, beneficiaryId, keccak256(ref))`. The contract only accepts the beneficiary registered for that seat.

---

## 11 · 12:00 · DEMO 4: the treasurer steals

*Pick up the treasurer hat. Put it on someone. If you can, put it on yourself.*

Now, I need a treasurer. The treasurer is the person with the login to the Investec account.
That's a normal bank account. Nothing on any chain can stop the signatory from moving money. So
what happens when they do?

*Get the next month paid quickly, then steal.*

`Run sheet: pay all, then steal 1000`

I've just moved a thousand rand from the stokvel account to my personal account, and I've
labelled it "Admin fees". Very professional.

*Left page: the debit line, "Admin fees".*

Now. The attestor, that separate key, signs the balance every twenty seconds. Watch the
reconciliation.

*Right page: "Short R1,000.00" stamp goes red.*

Bank holds twenty-nine thousand. Club is owed thirty. Short. And now let's try to close the
month.

`Run sheet: close`

*The screen goes red. FROZEN.*

★ Frozen. No payout. The contract will not release a cent while the bank holds less than the
club is owed. Not because I'm honest. Because it checked.

And every member is looking at this on their phone. There's no version of this where December's
money goes missing quietly.

*Take the hat off.*

`Run sheet: putback`

The money goes back, the next attestation shows it, the round closes. The club moves on. The
treasurer, we'll deal with later.

### Explain it: the tech, in plain words

- The treasurer can always move money: the Investec account is a normal account, and no code can stop its signatory.
- What the contract can do is notice. The attestor signs the real balance, R29,000. The club is owed R30,000. `closeRound` reverts with `ReservesShort(held, owed)`, and nothing can be paid out until the balance covers it again.
- This is "proof of reserves": the chain never holds the money, but it refuses to act while the money isn't there.

---

## 12 · 14:00 · DEMO 5: double webhook

*This one is about the relayer being wrong, not the treasurer being bad.*

The relayer is software, and software repeats itself. Retries, timeouts, a bug. What happens if
the bank tells the relayer about the same transaction twice?

*The slide shows the one-line diff between V1 and V2.*

This is version one of the contract, from a few weeks ago, and version two. The difference is
one line. In version one, this line isn't there.

*Point at `if (seen[investecRef]) revert AlreadyRecorded(investecRef);`*

Let's see what one line is worth. Version one first.

`Run sheet: double v1`

*The screen goes amber: COUNTED TWICE, with two numbers side by side. What V1 says that seat paid,
and what the bank received.*

Same bank transaction, sent twice. Version one records it twice. Look at the two numbers: ten
thousand rand according to the chain, five according to the bank. Two months from now, that
member would be paid out of money that doesn't exist. Amber, not red: nothing stopped this.
That's the bug.

Version two.

`Run sheet: double v2`

*The screen goes red. REFUSED.*

First one lands. Second one: AlreadyRecorded. The contract has seen that transaction
fingerprint before, and it will never accept it again. The relayer didn't have to be clever. It
just had to be stopped.

✂️ *Optional: read the error out loud.* That hash on the screen is the fingerprint of the
Investec transaction. It's what makes the contract's memory of the bank exact, one line per rand
that ever moved.

### Explain it: the tech, in plain words

- A webhook or poll firing twice is normal in real systems (retries, timeouts). Code has to be safe to run twice; engineers call that idempotent.
- V2 keeps `seen[keccak256(transactionId)]`. The first call sets it forever, and any repeat reverts with `AlreadyRecorded`.
- V1 is missing that one line, so the same R5,000 shows up as R10,000 on chain. Two months later someone would be paid from money that never existed.

---

## 13 · 16:00 · ✂️ DEMO 6: the fuzzer

*This whole segment is a cut. If you keep it, keep it fast.*

I found that bug in version one the boring way. I let a machine play ten thousand random months
against the contract.

`Terminal: ./scripts/fuzz.sh`

This is Foundry's invariant fuzzer. It calls the contract in random orders with random numbers:
contributions, duplicate webhooks, theft, refunds, time travel, closes, payouts. After every call
it checks four things that must always be true. The sum of what members paid equals the total.
Money in minus money out equals the pot. No transaction is ever counted twice. And the round
never closes while the bank is short.

*The suite fails. Point at the two-call reproduction.*

Version one breaks in seconds, and it hands me the shortest sequence that breaks it. Two calls.
Contribute, then the same webhook again. That's the reproduction I showed you a minute ago. The
same suite against version two: ten thousand calls, all four invariants hold.

If you take one engineering thing home tonight, take this. Write down what must always be true.
Let a machine try to make it false.

### Explain it: the tech, in plain words

- An invariant is something that must always be true. The fuzzer (Foundry) makes 10,000 random calls (100 runs of 100) and checks the invariants after every single one.
- The suite actually checks five: members' payments add up to `totalIn`; `totalIn - settledOut == pot + unsettled`; no reference recorded twice; no close while short; and `totalIn` equals what the bank really received.
- When it breaks something, it shrinks the failure to the shortest steps that still break it: contribute, then send the same webhook again.

---

## 14 · 17:30 · DEMO 7: vote

*Back to the committee.*

The stokvel wants to raise the contribution. Five thousand to six. In a WhatsApp group this is
a forty-message argument. Here it's a signature.

`Run sheet: propose raise`

*The left half of the board becomes the vote: "Raise the contribution, R5,000 to R6,000 a month",
six names, all dim, and a bar with the fourth notch marked.*

There it is, in English, for the whole room. Six names. Four signatures carries it.

*Turn to the volunteers.*

Any four of you: scan your card again, read the sentence, hold Approve.

*As the first phone shows the slip:*

Read it out for me, Thabo. *"Thabo approves: raise the contribution from R5,000 to R6,000."*
That's the message. Not a hash, not a transaction blob. A sentence a person can read before they
agree to it. And nobody's paying for gas: the card signs, the relayer pays.

*Each name lights up in its colour as that phone signs. After the fourth: "Majority reached.
Waiting period" and a countdown.*

Four of six. Strict majority. And now: nothing happens. Deliberately. There's a timelock. On
stage it's two minutes. In real life I'd set it to forty-eight hours, so a change that a majority
signed at eleven at night can still be looked at in the morning.

*Skip the timelock and execute.*

`Run sheet: execute`

*The vote card says "The contribution is now R6,000" and an APPLIED stamp lands. The roster
shows everyone who paid five thousand as a thousand short of the new amount.*

Executed. The contribution is six thousand. And that same vote signed twice? Let's not even try
it, there's a nonce in the signature, the second copy is dead on arrival. We tested it.

### Explain it: the tech, in plain words

- The phone signs an EIP-712 message, `Vote(proposalId, nonce)`, scoped to this contract and this chain. That's a structured message the wallet can show as a readable sentence, not a hex blob.
- The relayer submits it with `voteBySig` and pays the gas, so members never need crypto.
- Rules: a strict majority (4 of 6), then a timelock (120 seconds on stage, 48 hours in production). Proposals have a 7-day voting window and a 7-day execution window. The nonce means a signature can only be used once.

---

## 15 · 19:30 · DEMO 8: stolen card

*Walk over to Sipho. Take the card. Make it a little theatrical.*

Sipho. I'm so sorry. Your card's been stolen.

*Hold it up. This is the card from the opening line.*

This is the card I held up at the start. It's now in the hands of a thief, and the thief can
sign as Sipho. In most crypto systems, that's the end of the story. Lose your key, lose
everything.

Here, the committee can move Sipho's membership to a new card. Not the thief, the members.

`Run sheet: propose rotate`

*Hand Sipho the spare card, 06b. The vote card says "Move Sipho's seat to a new card" (with the
name Sipho's volunteer typed).*

Four signatures again. Same as before.

*Four volunteers scan and sign on their phones, then execute.*

`Run sheet: execute`

*"Sipho has a new card. The old card is nobody." APPLIED. In the roster, seat 06 keeps its name
and gets a "new card" tag.*

Now, the thief. That's me, with the old card.

`Your phone: scan the old card 06.`

*The slip says "Not a member". Show it.*

★ Not a member. The card that was Sipho ten seconds ago is a piece of plastic. Every vote it
ever cast still counts, because votes are counted per member, not per card. But it will never
sign as Sipho again.

*Sipho scans 06b with a phone.*

And Sipho, with the new card, is Sipho.

✂️ *Optional beat:* And a small detail for the people who build these things: the new card
can't vote a second time on anything the old card already voted on. Same member, one vote. The
contract remembers members, not keys.

### Explain it: the tech, in plain words

- A `RotateKey` proposal moves seat 06 from the old key to the spare card's key. It needs the same vote: 4 of 6, then the timelock.
- The contract's `idOf` map drops the old key, so the stolen card now gets `NotMember`.
- Votes are counted per member id, not per key, so the old card's earlier votes still stand and the new card can't vote a second time on the same proposal. This is social recovery: the group restores your access, no seed phrase needed.

---

## 16 · 22:00 · ✂️ Kill the server

*This is the second cut.*

One more thing, because I promised the relayer can't be trusted and I should prove it doesn't
matter.

`Run sheet: kill`

The backend just died. The dashboard still has the bank page, still has the chain page, still
has every event, because it reads them from the chain, not from my server.

*Wait for the restart line.*

And it's back, three seconds later, and it replayed the bank and the chain and sent nothing
twice, because it can't: the contract already has everything it would send.

You could delete my laptop and this stokvel would still know who paid.

### Explain it: the tech, in plain words

- The relayer has no database. On restart it reads the bank and the chain again and works out what is still to do.
- It can't double-send, because the contract would refuse a repeat anyway (`seen`, the settled payout state). Restarting is safe.
- The screens read state and events straight from the chain, so killing the backend only stops the narration. The record stays put.

---

## 17 · 23:00 · Honest limits and what's next

*Slower. This is the part that makes the rest believable.*

What this doesn't do, said plainly.

The relayer is trusted to report what the bank did. The contract can stop it lying twice, and
it can stop it paying the wrong person, but it can't see the bank's ledger. The members can.

Group accounts need KYC. Six people sharing an account with an API key is a demo, not a
product. The real version is a proper club account.

There's no tokenised rand here, on purpose. The day there is one that a bank stands behind,
the bank half of this gets simpler.

And these cards should be passkeys. Tonight you scanned a key into a website. That is exactly
what a crypto scam looks like, and in real life you never do it. A phone that signs, not a QR
you can photograph.

*Credits.*

None of this started with me. Peter Smythe's dual-auth card tutorial taught me how the card
runtime behaves, including the two-second rule. His swipe-and-save tutorial is where the
round-up pattern comes from. The links are on the slide and in the repo. This community is why
this exists.

### Explain it: the tech, in plain words

- Trusted: the relayer reports what the bank did. `confirmPayout` is a claim, not a proof. The beneficiary check and the public event trail limit the damage, and members can vote the relayer out.
- Trusted: the attestor signs the real balance. In production it would run on separate machines from the relayer, and it can be replaced by vote.
- Not done yet: passkeys instead of QR keys, a KYC'd group account, late fees and rage-quit, and tokenised rand.

---

## 18 · 24:00 · Close

*The repo QR is up. The quilt is on the screen.*

So. Six strangers, a bank account, a contract, and a thief.

★ We didn't replace the trust. We wrote it down where nobody can erase it.

*Beat.*

The repo is on the screen. Clone it, run one command, break it, and tell me what you broke.
Thank you to my committee. *Name them.* Thank you.

*Stay up for questions.*

### Explain it: the tech, in plain words

- If someone asks "so what is it, in one line": a normal bank account, with its rules and its record kept on a public ledger, and a messenger that can't make decisions.
- The repo runs the whole demo with one command, `./scripts/demo.sh --mock`, offline, or against the Investec sandbox. MIT licensed.

---

## A1 · Appendix · Threat model

*Only for questions. Leave it up while you answer, and point at the row they asked about.*

Every attack on this system is an attack on the record. The contract holds no money, so there's
nothing on chain to steal. The only way to win is to make the club believe something the bank
didn't do, or to pay someone the rules didn't pick. Here's every way I could think of to try.

### Explain it: the tech, in plain words

- **Dodgy treasurer, "pay me this month":** there's no function that sets a recipient. It's `round % members`. Moving a seat to a new key takes 4 of 6 votes plus the timelock.
- **Dodgy treasurer, takes rand out:** `closeRound` needs a signed balance under an hour old that covers `pot + unsettled`. If it doesn't, `ReservesShort` and payouts freeze.
- **Compromised relayer, records a payment twice:** `seen[ref]` is set forever on first use. The repeat gets `AlreadyRecorded`.
- **Compromised relayer, invents a huge contribution:** every credit is capped at R10,000 (`AmountTooLarge`), and the fake money shows up as a shortfall at close, because the bank never received it.
- **Compromised relayer, pays the wrong person:** `confirmPayout` only works for the beneficiary registered for the member who is due. Every payout is public with its bank reference, and members can vote the relayer out.
- **Vote thief, replays an old vote:** EIP-712 binds the signature to this contract and this chain, plus a nonce for each signer. One signature, one use.
- **Stolen card:** `RotateKey` moves the seat to a spare card. Votes count per member, so nobody gets an extra vote.
- Full model, invariants and static analysis results (no high or medium findings): `docs/SECURITY.md`.

---

## A2 · Appendix · Architecture

*Only for questions. The one-slide answer to "how does it actually fit together".*

Three columns. Investec holds the rand, the chain holds the rulebook, and the relayer in the middle
carries messages both ways. Two keys, and neither of them can choose who gets paid.

### Explain it: the tech, in plain words

- **Investec, the money:** the stokvel account (credits carry `STK-nn` references), the member cards running the round-up code, and members' own accounts, which receive payouts through `paymultiple` to saved beneficiaries.
- **Relayer, the messenger:** Node and TypeScript, four loops, no database. *Contributions:* poll credits, call `recordContribution(id, cents, keccak(txId))`. *Reserves:* read the balance, the attestor signs it, `postReserves`. *Payouts:* `closeRound`, `PayoutDue`, pay, `confirmPayout`. *Votes:* receive EIP-712 signed votes over HTTP and submit `voteBySig`. Restart it any time and it reads the bank and the chain again.
- **Chain, the rulebook:** Stokvel.sol stores members, what each one paid, `seen[ref]`, the pot, what's unsettled, the reserves, and the votes. It holds no funds, ever.
- **Readers:** the projector, the signing station and audience phones read events straight from the chain, and anyone can check on Basescan.
- Honesty line: sandbox and testnet only. Investec's sandbox doesn't remember transfers, so a thin overlay replays the accepted ones on later reads. Mock mode runs the same API shapes offline on the laptop.

---

## If a demo fails

Say this, and move on: "That's the live path. The recorded one is behind it." Then press the
`fallback on` in the run sheet and `fallback next` through the same demo from the script. The details are
in `FALLBACK.md`. Never apologise twice.
