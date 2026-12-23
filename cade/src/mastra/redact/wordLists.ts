/*
 * The words the name rules read, as data; the ones of our own text are in ownWords.ts.
 * All are lower case, with no accents. redact/words.ts asks these lists and nothing
 * else does.
 */

export const wordSet = (words: string) => new Set(words.trim().split(/\s+/));

/*
 * Everyday words that our own text does not use. In small letters they are words,
 * with a capital they may be a name ("I hope", "Hope").
 */
export const EVERYDAY_WORDS = wordSet(`
  absolutely accountant actor afraid afternoon amber analyst android anyways apple architect art
  asap associate aunt autistic autumn baby banker basil bay bear berry bet bird bishop blue boss boy
  boyfriend bright broke brown btw buddhist buddy bull camp captain carpenter catholic chase chef cherry chief coach
  colleague congrats consultant cook copay cousin coworker creek crystal curious dad daddy daisy dark deaf
  dear dentist developer diamond doctor donation donations duke dusty earl earnest electrician eve
  everybody excited fast felt ferpa fiance fiancee fish folks founder fox frank freelancer fyi
  garden gene ginger girl girlfriend glad gmail gold gone goodwill governor granddaughter grandkids
  grandma grandpa grandson gray green greetings grew grey guy guys haha happy hardware hart hazel
  hello hey hill hindu hipaa hiya holiday holly homemaker hope howdy hubby hunt husband interesting intern
  investment iphone iris ivy jade jewish jobless joy junior kid kiddo kids king knew knight lab lady lake lamb
  landlord lawyer lemon lesson light lily lol love lucky ma maam madam mama man manager maybe mayor
  mechanic men min misty mom mommy moon morning mountain mum musician muslim nah neighbor nice niece night
  noble nobody nope nurse ocean okay olive opal orange package pal papa parents park partner pastor
  pearl penny pharmacist pink plumber poor pope pregnant president prince professor programmer
  purple queen rain ran realtor red remote retiree reverend rich ridge river rock roommate rose rosemary
  ruby rusty sad sage sandy sat savage saw scientist semester senator sergeant sharp shift sibling siblings
  sincerely sir sky slow snow son sons sorry stepdaughter stepson stipend stone stood stormy strong
  structural stuck summer sun sunny sup supervisor sweet swift tall technician teen teenager tenant
  thank thanks therapist therapy thought tired toddler tomorrow tonight tree trustee tutoring twin twins ttee uncle uniformed
  verizon very veteran vice violet visit wealth wealthfront week white widowed wife wild wise wish wives
  wolf woman women wood worried writer yeah yellow yep yessir yesterday
`);

/*
 * Given names that are common in the United States. A name here is a hint and
 * never enough by itself: it says that "i'm dana" gives a name and "i'm paid" does
 * not. Written for this file; it is no copy of a published list.
 */
export const GIVEN_NAMES = wordSet(`
  aaliyah aaron abby abdul abdullah abel abigail abraham ada adaline adam addison adela adelaide
  adele adeline aditi aditya adnan adolfo adrian adriana adrienne agnes agustin ahmad ahmed aida
  aidan aiden aileen aimee aisha aiyana ajay akash akira al alan alana alba albert alberto alec
  alejandra alejandro aleksandr alessandra alex alexa alexander alexandra alexandria alexia alexis
  alfonso alfred alfredo ali alice alicia alina alisha alison alissa allan allen allison alma
  alondra alonso alonzo alphonse althea alvaro alvin alyson alyssa amal amanda amani amara amari
  amber amelia amina amir amirah amit amos amy ana anand ananya anastasia andre andrea andreas
  andres andrew andy angel angela angelica angelina angelo angie anh anil anita anjali ann anna
  annabelle anne annette annie annika anthony antoine antoinette anton antonia antonio anya april
  archana archie ari aria ariana arianna ariel arjun arlene armand armando arnold aron art arthur
  arturo arun arvind asher ashley ashlyn ashok ashton asma astrid athena aubrey audrey august
  augustus aurelia aurora austin autumn ava avery avi axel ayaan ayan ayesha aylin bailey barbara
  barry bart beatrice beatriz beau becky belinda bella ben benedict benjamin bennett benny
  bernadette bernard bernice bert bertha bessie beth bethany betsy bettie betty beverly bharat
  bianca bilal bill billie billy blaine blair blake blanca blanche bo bob bobbie bobby bonnie
  boris boyd brad bradford bradley brady brandi brandon brandy brayden breanna brenda brendan
  brenna brennan brent brett brian briana brianna bridget brielle britney brittany brock brody
  brooke brooklyn bruce bruno bryan bryant bryce brynn burt byron caitlin caleb calvin cameron
  camila camille candace candice cara carey carissa carl carla carlos carlton carly carmen carol
  carole carolina caroline carolyn carrie carson carter cary casey cassandra cassidy cassie
  catalina catherine cathy cecelia cecil cecilia cedric celeste celia cesar chad chandler chandra
  charity charlene charles charlie charlotte charmaine chelsea chen cherie cheryl chester chloe
  chris christa christian christie christina christine christopher christy cindy claire clara
  clarence clarissa clark claude claudia clay clayton clement cleo cliff clifford clifton clint
  clinton clyde cody cole colette colin colleen collin connie connor conor conrad constance cooper
  cora corey corinne cornelius cory courtney craig cristian cristina crystal curt curtis cynthia
  daisy dakota dale dallas dalton damian damien damon dan dana dane dani daniel daniela danielle
  danny dante daphne darius darla darlene darnell darrell darren darryl daryl dave david davis
  dawn dean deanna deborah debra declan dee deepa deepak deepika deidre deirdre delia della
  delores demetrius denis denise dennis derek derrick desiree desmond destiny devin devon dewey
  dexter diana diane dianna dianne diego dilip dillon dimitri dina dinesh dion dirk dolores
  dominic dominick dominique don donald donna donovan dora dorian doris dorothea dorothy doug
  douglas doyle drew duane dustin dwayne dwight dylan earl earnest ebony ed eddie edgar edith
  edmund eduardo edward edwardo edwin edwina efrain eileen elaine eleanor elena eli eliana elias
  elijah elisa elise eliza elizabeth ella ellen ellie elliot elliott ellis elmer eloise elsa elsie
  elvira elvis emerson emil emilia emiliano emilio emily emma emmanuel emmett enid enrique eric
  erica erick erik erika erin ernest ernesto ernie errol esmeralda esperanza esteban estella
  estelle esther ethan ethel eugene eugenia eunice eva evan evangeline eve evelyn everett ezekiel
  ezra faith farah farhan fatima fay faye federico felicia felicity felipe felix fern fernanda
  fernando finn fiona flora florence floyd forrest frances francesca francine francis francisco
  franco frank frankie franklin fred freda freddie frederick frida gabriel gabriela gabriella
  gabrielle gail galen garrett garry garth gary gavin gayle gemma gene geneva genevieve geoffrey
  george georgia georgina gerald geraldine gerard gerardo german gertrude gianna gideon gilbert
  gilberto gina ginger giovanni gisela giselle gladys glen glenda glenn gloria gonzalo gordon
  grace gracie graciela graham grant grayson greg gregg gregory greta gretchen griffin guadalupe
  guillermo gus gustavo guy gwen gwendolyn hadley hailey hal haley hamid hana hank hanna hannah
  hans harish harold harper harriet harris harrison harry harsh harvey hassan hattie hayden hazel
  heath heather hector heidi helen helena helene henrietta henry herbert herman hilary hilda
  hollis holly homer hope horace howard hubert hudson huey hugh hugo hunter hussein huy ian
  ibrahim ida ignacio igor ila ilene iliana imani imran ina india indira ines ingrid ira irene
  iris irma irvin irving isaac isabel isabella isabelle isaiah isaias ishaan ishmael isla ismael
  israel itzel ivan ivana ivy jace jack jackie jackson jaclyn jacob jacqueline jacques jada jade
  jaden jagdish jaime jake jamal james jamie jan jana jane janelle janet janice janine jared
  jasmin jasmine jason jasper javier jay jayden jayesh jayla jayne jean jeanette jeanne jeannie
  jeff jefferson jeffery jeffrey jen jenna jennie jennifer jenny jerald jeremiah jeremy jermaine
  jerome jerry jesse jessica jessie jesus jill jillian jim jimmie jimmy jin jing jo joan joanna
  joanne joaquin jocelyn jodi jody joe joel joelle joey johanna john johnathan johnnie johnny jon
  jonah jonas jonathan jordan jorge jose josefina joseph josephine josh joshua josiah josie joy
  joyce juan juana juanita judah jude judith judy jules julia julian juliana julianna julie juliet
  juliette julio julius june jung justin justine kaitlyn kala kamal kamala kamila kara karan
  kareem karen kari karim karina karl karla karthik kate katelyn katherine kathleen kathryn kathy
  katie katrina katy kavita kay kaya kayden kayla kaylee keisha keith kellie kelly kelsey kelvin
  ken kendall kendra kendrick kenji kenneth kenny kent kenya kerry kevin khadija khalid khalil
  kiara kiera kieran kim kimberly kiran kirk kirsten kobe krista kristen kristi kristin kristina
  kristine kristopher krystal kunal kurt kwame kyla kyle kylie kyra lacey lakshmi lamar lana lance
  landon lara larry lars lata latasha latisha latoya laura lauren laurence laurie lavonne lawrence
  layla lea leah leandro leanne lee leela lei leigh leila leland lena lenora leo leon leona
  leonard leonardo leonel leroy lesley leslie lester leticia levi lewis li liam liana lila lilian
  liliana lillian lillie lily lin lina lincoln linda lindsay lindsey ling linh linnea lionel lisa
  liu liz liza lloyd logan lois lola lonnie lora lorena lorenzo loretta lori lorna lorraine lottie
  lou louis louisa louise lourdes lucas lucia lucian luciana luciano lucille lucinda lucy luigi
  luis luisa luke luna lupe luther luz lydia lyle lynda lynette lynn lynne mabel mac mackenzie
  macy madeline madelyn madison mae magdalena maggie magnus mahesh mahmoud maisie makayla malachi
  malcolm malia malik mallory mandy manish manoj manuel mara marc marcel marcella marcia marcie
  marco marcos marcus margaret margarita margie margo margot marguerite maria mariah mariam marian
  mariana marianne maribel marie mariel marilyn marina mario marion marisa marisol marissa
  marjorie mark markus marla marlene marlon marsha marshall marta martha martin martina marty
  marvin mary maryam mason mateo mathew matilda matt matteo matthew mattie maureen maurice
  mauricio max maxine maxwell may maya mckenna mckenzie meera megan mehmet mei melanie melba
  melinda melissa melody melvin mercedes meredith mia micah michael michaela micheal michele
  michelle miguel mika mike mila mildred miles milo milton min mindy minerva ming minh miranda
  miriam misty mitchell modesto mohamed mohammad mohammed mohan moises mollie molly mona monica
  monique monte monty morgan moses muhammad muriel mustafa mykel myles myra myron myrtle nadia
  nadine nancy naomi narayan nasir natalia natalie natasha nate nathan nathaniel naveen nayeli
  neal ned neeraj neha neil nell nellie nelson nestor nettie neva nguyen nicholas nick nicolas
  nicole nigel nikhil niki nikita nikki nikolai nina nisha nita noah noel noelle nola nora norah
  noreen norma norman nova octavia octavio odessa olga olive oliver olivia ollie omar opal ophelia
  ora orlando orville oscar osvaldo otis otto owen pablo paige pam pamela parker pascal pat
  patience patrice patricia patrick patsy patti patty paul paula paulette pauline payton pearl
  pedro peggy penelope penny percy perry pete peter petra peyton phil philip phillip phoebe phuong
  phyllis pierce pierre piper porter pradeep pranav prashant precious preeti presley preston
  prisca priscilla priya priyanka quentin quincy quinn quinton rachel rachelle rafael rahul raj
  rajesh rakesh ralph ram ramesh ramiro ramon ramona randal randall randolph randy raphael raquel
  rashad rashid raul ravi ray raymond reagan reba rebecca rebekah reed reese reggie regina
  reginald reid rekha remy rena rene renee renuka reuben rex reyna rhea rhoda rhonda ricardo rich
  richard rick rickey ricky rico riley rishi rita ritu river rob robbie robert roberta roberto
  robin robyn rocco rochelle rocio rocky rod roderick rodger rodney rodolfo rodrigo rogelio roger
  rohan rohit roland rolando roman ron ronald ronan ronda ronnie roosevelt rory rosa rosalie
  rosalind rosalyn rosario rose roseanne rosemarie rosemary rosie roslyn ross rowan rowena roxanne
  roy ruben ruby rudolph rudy rufus rupert russ russell rusty ruth ryan rylee sabina sabrina sadie
  sage saira sal sally salma salvador salvatore sam samantha samir sammy samson samuel sandeep
  sandra sandy sanjay santiago santos sara sarah sasha satish saul savannah sawyer scarlett scott
  sean sebastian selena selina selma serena serenity sergei sergio seth shane shania shannon
  shanti shari sharon shaun shauna shawn shawna shea sheila shelby sheldon shelia shelley shelly
  sheri sherman sherri sherrie sherry sheryl shilpa shirley shiv shreya shruti sidney sienna
  sierra silas silvia simon simone sky skylar sneha sofia sonia sonja sonya sophia sophie spencer
  stacey stacy stan stanley stefan stefanie stella stephan stephanie stephen sterling steve steven
  stewart stuart sue summer sunil sunita suresh susan susana susanna susannah susanne susie
  suzanne sven swati sybil sydney sylvester sylvia tabitha talia tamara tameka tami tamika tammy
  tania tanisha tanner tanya tara tariq tasha tate tatiana tatum taylor ted teddy terence teresa
  teri terrance terrell terrence terri terry tessa thad thaddeus thanh thelma theo theodora
  theodore theresa therese thomas thuy tia tiana tiffany tim timmy timothy tina tobias toby todd
  tom tomas tommie tommy toni tonia tony tonya tori tracey traci tracie tracy travis tremaine
  trent trenton trevor tricia trina trinity trisha tristan troy trudy tuan tucker tyler tyra
  tyrone tyson ulysses uma umar ursula usha valentina valeria valerie van vance vanessa vaughn
  velma venkat vera vernon veronica vicente vicki vickie vicky victor victoria vijay vikram vince
  vincent vineet viola violet virgil virginia vishal vivek vivian vivienne vlad vladimir wade
  walker wallace wally walter wanda warren waseem wayne wendell wendy wes wesley weston whitney
  wilbert wilbur wiley wilfred will willa willard willie willis willow wilma wilson winifred
  winnie winston wyatt xander xavier ximena yan yang yasmin yasmine yesenia ying yolanda yosef
  youssef yuki yuri yusuf yvette yvonne zach zachary zack zahra zainab zane zara zelda zion zoe
  zoey zoya
`);
