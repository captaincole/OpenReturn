# Questions: Schedule K-1 (Form 8865)

Schedule K-1 (Form 8865) is the K-1 a Form 8865 filer completes. It sends no amount to another form: the filer's own share reaches Form 1040 through his K-1 fact (`k1.foreign_partnership.<id>`) and the pass-through layers, and the other partners' K-1s are not his income.

The form's face is not in the corpus (no `irs-8865-schk1-face-2025` document): the face text in the rules is quoted from the 2025 PDF (`sources/2025/forms/federal/8865-schedule-k-1/blank.pdf`, created 11/7/25). Every other citation is a block of `irs-8865-inst-2025`.

## What the engine reads

- The partnership fact: Part I (item A1 is Form 8865 item G2(a); A2 is item G2(b), `item-a2::b01`; B is item G1).
- The filer's own K-1 fact, which the partnership fact names (`k1Key`): items E to G and Part III. Items C and D1 come from the return.
- `foreign_partnership.<slug>.partner_k1s`: each other partner's K-1, matched by the name Schedule A-1 or A-2 gives. Stated answers.

## Who gets a copy

- The filer's own, for a Category 1 or 2 filer with a direct interest (`schedule-k-1::b01`).
- A Category 1 filer: each U.S. person on Schedule A-1 (`schedule-k-1::b01`, `schedule-a-1-certain-partners-of::b01`).
- A U.S. transferor under the gain deferral method whose partnership files no Form 1065: each related foreign partner on Schedule A-2 (`schedule-k-1::b03`).
- None when the partnership files Form 1065 and the filer's own K-1 is the Form 1065 one (or none is named): the relief lets the filer attach the partnership's Form 1065 K-1s (`relief-for-category-1-and-2-filers-when-the::b01`, `::b02`).

## Doubts with no conflicting text

1. **Schedule A-1 rows are taken as 10% partners.** A Category 1 filer lists only U.S. persons with a 10% direct interest. A filer who is also Category 3 may list a related partner under 10% (`schedule-a-1-certain-partners-of::b01`); the engine still asks for that partner's K-1. A person already on Schedule A is not repeated on A-1, so a 10% U.S. partner listed only on Schedule A gets no K-1 here.
2. **Item D2 is blank.** No fact holds an interest owned through a disregarded entity.
3. **Item E prints the percent as stated** ("60"); the face prints "%" beside it.
4. **An item printed "STMT", and more coded items than a box has rows, are gaps.** The engine writes no attached statement (`item-a2::b02`, `::b03`).
5. **Box 16 checked is a gap.** Schedule K-3 (Form 8865) is not written (issue #1053, decision 2).
6. **The golden PDF holds the first copy only.** A later copy (another partner's) is checked by the unit tests (`tests/unit/federal/8865-schedule-k-1/`).
7. **The other partners' K-1s are not checked against the partnership's Schedule K.** The shares should add to Schedule K; the engine prints what is stated.
