import { wordSet } from "./wordLists";

/*
 * The words our own text is made of: the labels of the forms, Cade's instructions
 * and skills, what the tools and the engine say (each word they print in small
 * letters, once is enough), and the months, days, states, countries and peoples.
 * One of these can be a name (Grant, May, Long, Price, Page, Will), and hiding it
 * wherever it stands would take the words out of Cade's own instructions.
 * A plural, "-ed", "-ing", "un-" and the like are not listed: words.ts knows them.
 */
export const OWN_WORDS = wordSet(`
  aba abandoned abandonment able about above abroad absence absent absolute absorb abuse academic
  academy accelerated accelerates acceptable acceptance accepted accepts access accessible
  accordance according account accrual accrue acct accumulated accurate achieve achievement
  acknowledge acquire acre across acrs act activate active activity actual actuarial add
  additional addr address adjust adjustment administrative administrator adopted ads adult advance
  advantage adverse advertising advice advise adviser advisor advisory advocacy affected affiliate
  affirmative african after again against age agency agent aggregate agi ago agree agreement agri
  agricultural agriculture aide air aircraft airfare airplane airspace ais alabama alarm alaska
  algae alien alimony alive all allocable allocate allow allowable allowance alloy almost alone
  alongside alpha alphanumeric already also alter alteration alternate alternative although
  alumina aluminum always alzheimer ambiguous amend amendment america american ammonium among
  amortizable amortized amortizes amount amt amti analysis and angle animal animals animate annual
  annualized annuity annulled another answer anti anticipated antimony any anyone anything
  anywhere aoc aotc apart apartment apex app appeals appear appendix applicable applicant applied
  appointed apportionable apportioned apportioning apportionment apportions appraisal appraised
  appraiser apprentice apprenticeship appropriate approval approved approximately april apt arab
  archer architectural are area aren arises arizona arkansas arm armed arose around arrangement
  array arrived arrives article artist arts asian ask assembly assess assessment assessor asset
  assign assignment assist assistance assistant associated assumed assumption athletics ati atin
  atmosphere attach attachment attended attest attestable attorney attributable attribute audit
  auditor august australia austria auth author authority authorize auto automated automatic
  automobile avail available ave avenue average avoid avoidance award aware away back background
  backsheet backup bacteria bad baht balance ban bank bar bare bargain barite barriers base
  baseline basic basis batch battery bauxite beach bearing bears beats became because become been
  before began begin begun behalf behavior behavioral behind being belgium believed belong below
  beneficiary benefit beryllium besides best better between beyond big bill bin binding biodiesel
  biofuel biogas biomass birth birthday black blade blank blendstocks blind blindness block
  blocker board boat body boiler boilerplate bona bond bonus book booklet boolean born borrowed
  borrower both bought boulevard bound box boycott bracket branch brazil break breakdown breast
  breeding bribes bridge brief bring britain british broadly broker brokerage brother bucket build
  built bullet bundle bureau burning buses business busy but button buy buyer cade cadmium cal
  calc calcium calculate calendar california call caller came campaign campus can canada canadian
  cancel canceled cancer candidates cannabis cannot canon canonical cap capable capacity capita
  capital capitalized capitalizing capture car carbon carbonate card care carefully caregiver
  carolina carried carrier carry carryback carryforward carryover case cash casino casualty
  catalog catch category cattle cause caveats cde cdss cdtfa cease ceiling cell census center
  centimeter central centralized cents cerium certain certificate certified certifier certify
  cesium cetera cfc cfr chain chance change chaplain chaplains chapter character charge charitable
  charity chart charter chat check checkbox checklist chemical chemosynthesis child childcare
  children chile china chinese choice choose chopping chose chosen chromium church churning circle
  circuit circularity circumstances cite citizen citizenship city civil civilian claim claimable
  claimant clarified clarify class classified classify classroom clean clear clergy click client
  clinical clipped close closer closest clothes cnmi coal coast cobalt code col collapse
  collectibles college colombia colorado columbia column combat combine come commencing commerce
  commercial commissions commit committee commodity common commonwealth communications community
  commuting company comparable compare comparison compete complete completeness compliance
  complied comply component compose compound comprehensive compressed compute computer concentrate
  concerning concierge concisely concrete conditioner conditioning condominium conduct conference
  confidence confident confirm conflict conform conformity connected connecticut consent
  consequence considered consistent consisting consolidated consortia const constructed
  constructive consult consumed consumer contact contain containment content contest context
  contingent continue contract contractor contractual contradicted contradicting contradictory
  contradicts contribute control controllers convenience converge conversational convert convicted
  cooperate cooperative coordinates cop copied copper copy copyright copyrights corner coronavirus
  corp corporate corpus correct corrective correspondence corresponding corresponds corroborate
  cost could couldn counsel counselor count counter counterparty country county couple course
  court covenant cover coverage coverdell cpa created credential credit creditable crisis criteria
  critical crop cross crude cruelty cruising crypto crystalline ctc cuba cumulative curative
  currency current cusip custodial custody custom customarily customer cut cycle cyprus daily
  dakota damaged dash dashboard data date daughter day daycare dcn dealer death debt debtor
  debugging dec deceased decedent december decide decider decimal declare decline decrease decree
  dedicated deduct deductible deemed default defer deferral deficit defined definitely
  definitional definitions degrading degree delaware delivered delivery delta demand dementia
  demonstrate denial denied denmark denominated dental deny department departure depend dependency
  dependent deposit depreciable depreciated depreciates derivations derive describe desert design
  designate designee designer desk despite destroyed detail detect determinable determine
  development device dhs did didn died diem diesel diff differ difference different differential
  dig digit digital diligence dioxide direct director disabled disagree disagreement disallowed
  disallows disappears disaster disc discharge disclose disclosure discount discover discovery
  discuss disease dismiss displacement display disposal dispose disqualified disqualifying
  disregarded dissenting distance distilled distinct distinguish distinguished distributed
  distributive district div divested divestiture divide dividend divorce dob doc document does
  doesn doing dollar domain domestic domicile domiciliary don donate donated done donee donor door
  dot double down downstream draft drawn drilling drive driven driver drop drove drug dual due
  duplicating during duty dye dyed dysprosium each earlier early earn earners easements easier
  east easy echo ecn economic edge educational educator effect effective efficiency efficient
  effort eggrt egypt eic eight eighteen eighth ein eitc either elderly elect elections elective
  elector electric electrical electricity electrochromic electrode electronic elements eleven
  eligible eliminated eliminating elm else elsewhere email embedding emergency emerges emit
  employed employee employer employing employment employs empowerment empty enabled enabling
  enclose encrypted end endangered energy enforceable enforcement engage engine engineer england
  english enhanced enough enroll enrollment ensured ensures ensuring enter enterprise
  entertainment entire entitled entity entry enum environmental eor epa epf equal equipment equity
  equivalent err erroneous error esa escaped escrow establish estate estimate etc etcetera eti
  european europium evals evaluate evaluator even event eventually ever every everyone everything
  everywhere evidence exact exam examining example exceed except excess excessive exchange
  excludable exclude exclusive exempt exercise exist existence exit expand expatriate expect
  expenditure expense expensive experience experimental expert expired explain explanatory
  explicit exported express expressed extend extent exterior extra extract extractor extraordinary
  extraterritorial face facilit facilitator fact factor factory fades failed failing fails failure
  fair faith fake fall fallback false family far farewell farm farmer farmland farmworker fastener
  fatca father fault favored fax february federal fee feed feedstock feel feet fell fellowship
  felony fema female ferrochromium ferrotungsten ferrovanadium fertilizing few fewer fide fidelity
  fiduciary field fifteen fifth fifty figure file filename filer fill filler film final finalize
  finance financial find fine finish finite finland fire firefighters firm first fiscal fishing
  fit five fix fixture flag flight flip floating flood floor florida flow fluoride fluorspar fmv
  folks follow food foot footage for force forecast foreign forest forever forfeited forget form
  formal format formate former formula forward foster found four fourteen fourth fractional frame
  franc france franchise fraudulent free freelance freight french fresh friday friend fringe from
  front fruit fruits ftb fuel full fully functional functions fund fundraising furnace furnished
  furniture further futa future gadolinium gain gainful gallon gambling gap garage gardening gas
  gasoline gate gather gave gen general generate genuinely geological georgia geothermal german
  germanium germany get gift gig gilti give given glass global goes going golden good goodwill got
  gov govern government governmental grace gracefully grade graduate grains grandchild
  grandchildren granddaughter grandfather grandmother grandparent grandson grant grantor
  granularly graphitic great greater greatest greece greenhouse greeting gross ground group
  growing growth guam guarantee guess guests guidance guide had half halfbrother halfsister
  hampshire hand handle handler handy happen harbor hard hardship has hasn have haven hawaii hdhp
  head header headline health hear heat heater heavy held help her here hereby heritage heuristics
  hhtc high higher highest highway hire his historic hit hobby hoh hold holder home homebuyer
  homeless homeowner honor horsepower horses horticultural host hot hour house household
  housekeeper hovering how hsa https human hundredths hungary hurricane hybrid hydrogen
  hydrokinetic hydropower hydroxide hypothetical iceland idaho identical identifiable identified
  identifier identify identity idle ids ies iii ill illegal illinois image immediate immune impact
  impaired impairment implement import important imposed improve improvement imputed inaccurate
  inc incarcerated incentive incident incidental include includible income incomplete inconsistent
  incorporated incorrect increase incremental increments incur indebtedness indefinite independent
  index india indian indiana indicate indirect indium individual indonesia industrial industries
  ineligible infant infer info informed infrequently ingest inherently inheritance inherited
  initial injectant injected injured inmate input inquiries insensitive inside insider insolvency
  insolvent inspect inst installed installment instanceof instead instr instructed instructor
  instrument insufficient insurance insured insuring int intake intangible integer integrated
  intend intensity intercity interest interference intermediary intermediate internal
  international interpret interpretive intervening into introduce invalid invent inventory
  inverter invest investment investor invite invoice invoking involuntary involve involvement iowa
  ira iran iraq irc ireland irish iron irr irrevocable irs islamic island isn iso isolated isr
  israel issuance issue issuer italian italy item itemize itemizer itin its itself jamaica jan
  january japan japanese jargon jersey job join joint jordan json judge judgment july june jury
  just kansas keep kentucky kenya keogh kept kerosene key keyword kickbacks kickout kid kilograms
  kilowatt kind kindergarten know knowledge knowledgeable known kore korea korean krona krone
  kuwait label labor laborers lacks land landfill lane language large larger largest las last late
  later latest latitude laundry law lawful layer lca lead leakage leaked lean leap learning lease
  least leave lebanon left legacy legal lender lending length lenses lep less lessee lesser lessor
  let letter level lexical liability library license lieu life lifecycle lifetime like lime limit
  line liner link liquefied liquid liquidating list literal lithium litigated live livestock llc
  load loan local locality locate lock lodging log login long longer longitude look lookup loop
  los loss lost lot louisiana low lower lowercased lowest ltc ltcg lump luxembourg machine
  machinery macrs made magi magnitude mail mailbox main maine maintain maintenance major majority
  make male malformed malta managed management manager managerial mandatory manganese manner
  manufacturer manufacturing many map march margin marginal mariana marine marital mark markdown
  marker market marketable marketplace marriage married maryland masked mass massachusetts master
  mastra match material math matters matures max maximize maximum may mcc meals mean meaningfully
  meant measure mec mechanics medals medi media medicaid medical medicare medicine medium meet
  megawatt member memorial memory mental mentioned mentions merchant merchantable merge message
  met meters method metric mexican mexico mfj mfs michigan microgrid microturbine mid middle might
  migrate mile mileage miles milestones military mill million mineral mines minimal minimum mining
  minister minnesota minus misc miscellaneous mismatch misreported missing mississippi missouri
  mixed mode model modified module moment monday money monoxide montana month more morocco
  mortgage most mother motor move msa much multi multifamily multiple multiplied multiplier must
  mutable mutual mvp myself name nameplate nanny narrate narrowest national nationality native
  natural naturalized nature nearest nebraska nec necessary need needy negative neither neodymium
  nephew net netherlands network nevada never new newer next nickel niece niit nine nineteen
  niobium node nol nominee non none nonimmigrant nonrecourse nor normal north northern norway nos
  not notary note nothing notice notified nov november now npm nua nuclear null num number
  numerator numeric nutrients oak object obligated obligation observant obtain obvious occasional
  occupant occur oceans oct october odometer off offered office officer official officio offset
  offshore often ohio oil oklahoma old older oldest olympic omit once one ongoing online only
  onset onto open operate operative operator opportunity optical option optional order ordinary
  oregon org organ organized origin original originating orphan other otherwise our out outcome
  output outright outside outstanding over overall overflow overlap overnight overpaid overpayment
  override overruled overseas overstating overtime overwrite owe owed own owner ownership oxide
  pacific pad page paid pair pakistan panama panel paper parachute paragraph paralympic
  paraphrasing paratungstate parcel parent parentheses parish parking parkinson parks parkway
  parse part partial participant participate particular partner partnership party pass passage
  passenger passive passport password past paste patents path patron pattern pay payable payee
  payer payload payment payor payroll pct pdf peace peat pedigreed penalty pending pennsylvania
  pensions pentoxide people per percent percentage perform performance period periodic periodical
  perjury permanent permit persistently person personal pertaining peru peso petroleum phase
  phaseout philippines phone photograph photosynthesis photovoltaic phrase physical physician pick
  picture piece pilot pin pipeline place placeholder placement plain plan plant planting plants
  platform plaza please pledged plug plumbing plus point poland policy policyholder political
  polysilicon ponzi pool populate portfolio portugal positive possesses post postal postpone
  postsecondary potential pound poverty power practitioner praseodymium pre precedence preceding
  predecessor predicate predict predominantly preexisting prefer preference preferential prefix
  premerchantable premium prep prepare preparer preschool presence present presidential prevailing
  prevented previous price primarily primary principal principle print prior prison privacy
  private prize pro problem proc procedure proceed process produce producer product productive
  professional profile profit profitable program progress prohibited prohibits project prompt
  propane properly property proportional proportionate proposal proposed proposes proprietor
  proprietorship prorated prorates prose protect protected protocol provide provider province
  provisional proximity pruning pse pso ptc pte ptin ptp ptps pub public published publishes
  puerto pull pump purchase purchaser pure purified purity purpose pursuant push put pwa qbi qcd
  qef qjv qmid qof qsehra qss qtp qualified qualify quality quantity quarter query quote race
  radio railroad raise rancher range rare rata ratable rate rather ratio rationale raw rdp reach
  reachable read readable ready real reality realized reallocated rear reason reasonable
  recalculating recapture receipt receivable receive recent recharacterize recipient recite
  reclassified recognize recommend recompute reconcile record recourse recoverable recovery
  recurring recycle redacted redactor redeemed redetermined redo reduce ref refer reference
  referral refigure refinance refiner refinery refining reflect reformat refrain refresh refueling
  refund refundable refuse regard regardless regenerate region regional register registry regs
  regular regulated regulatory rehabilitated reimbursed reimbursement reinsurance reissuance
  reissued reit rejected relate relationship relative release relevance relevant reliance relied
  relief relies religion religious relinquished relying remain remainder remember remic remittance
  remitted removal remove ren render renderers renew renewable renewal rent rental renter reorder
  repackaging repaid repair repaying repayment repays repeal repeat replace replacement reply
  report reportable represent representative republic request require requirement requisite resale
  research resell reserve reservist reservoir resided residence residency resident residential
  residual resold resolve resolver resource respect response rest restrict result retail retain
  retired retirement retried retrieval retrieve retrofit retry return returnable retype rev
  reveals revenue review reviewer revised revisit revoke rhode ric rico rideshare right risk road
  role roll rollover romania roof room roth rough round roundtrip route routine row royalty rrb
  rrta rtaa rtc rtn rule run rupee russia russian safe safety said saint salaried salaries salary
  sale salt same samoa sample samples san sanctioned sanity santa satisfied satisfy saturday
  savings say scale scan scenario scha schb schc schd sche schedule schema scheme schf schi schj
  schk schl scholarship school science scope scotland scrap scratchpad scrolling sdi sea search
  sec second secondary secretary sector secure security see seed seen segment select self sell
  seller semantic semiconductor send senior sent sentence sep separate separators sept september
  sequentially sequesters serial series serve server service servicemember set settle settlement
  setup seven seventeen seventh seventy several severe shaded shall shape share shareholder
  sharper sheet shelter shipped shipping short shortens shorter should show shown sick side
  sidecar sign signal signature signer significant silver similar simple simplified since
  singapore single sister site sitter six sixteen sixth sixty size skill skip skylight skylights
  slcsp slip slot slug slugified slugify small smaller smallest smllc snowstorm soc social soften
  software soil solar sold sole solve some someone something sometimes somewhere son sort sought
  sound soundstage source south space spain span spanish sparse spec special specialized species
  specific specified specify spent spirits split splitter spoilage sponsor sports spousal spouse
  spraying spread spring square src ssa sse ssn sstb stable stage stand standalone standard staple
  star start startup state statement status statute statutory stay ste steady step stepbrother
  stepchild stepdaughter stepfather stepmother stepparent stepsister stepson stewardship still
  stipends stmt stock stolen stop storage store stove straddle straight strategy stray street
  strict strikes string stripping strips strongly structure student sub subcontractor subject
  submitted subpart subsequent subsidiary subsidized subsidy substance substantial substantiate
  substantive substitute subsurface subtotal subtract successful successor such sufficient suffix
  suggest suite sulfate sulfur sulphate sum summarize summary sunday supplement supplemental
  supplied supplier supplies support sure surface surplus surprises surveying surveys surviving
  suspended sustainable suv sweden switzerland symbol sync synthetic syria syrian system tab table
  tabular tag tailored taiwan take taken tangible target taught tax taxable taxpayer teacher
  technical technology telephone tell telluride tellurium temporarily temporary ten tenants
  tennessee tentative term terminally terminate terrace territory tertiary test tetrachloride
  texas text thailand than that the theatrical theft their them themselves then there thereafter
  thereof thermal these they thin thing think third thirteen thirty this those though thousandths
  thread threat three threshold threw through throughout throwback thursday ticker tie tiebreaker
  tier timber time timeshares tin tip title today todo together token told tolls tons too took
  tool top topic total touch toward tower town trace track tract trade trademarks trader
  traditional trail trainee training trains transfer transferee transferor transit transitions
  translate transport trash travel treas treasury treat treatment treaty tri triangular tribal
  tribe triggered triggering triggers trimmed trip trisulfide truck true trump truncated trust
  trustee truth try tsunami tube tuesday turbine turf turkey turn twelve twenty twice two type
  typeof ubia ukraine ultimate uncollected under underdetermined underground underpayment
  unexhausted unforeseeable union unique unit unitary university unrecap unrecovered unreversed
  until untouched update upload upon upper ups upstairs upstream url usage usc use used useful
  user using usual utah utilities utilize vacant valid valley value van vanadium varied various
  vault vector vegetables vehicle vendor venezuela venture verbal verbatim verdict verified verify
  vermont vessel veterans via viable victim vietnam vii vin violated violates virgin virginia visa
  visible visual visually vocabulary voice voided voluntarily voluntary volunteered vote voter
  vouchers wafer wage wager wait waive waiver walk want war warehousing warm warning warranty was
  wash washington wasn waste water watt way weak web website wednesday weeks weigh weight well
  went were weren west what whatever when whenever where whether which whichever while
  whistleblower who whole wholesale wholly whom whose why wide wider widget wildfire wildlife will
  win wind window winnings wins winter wiring wisconsin with withdrawal withdrawn withheld
  withhold within without won word work worker workflow workforce workpaper worksheet workshop
  worldwide worth would write written wrong wyoming xiv xxx xxxx year yen yes yet you young
  younger your yourself youth yrs yttrium yyyy zero zip zone
`);
