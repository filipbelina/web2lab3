(() => {
  //konstante
  //konstante "igre"
  const CanvasWidth = 900;
  const CanvasHeight = 600;

  //konstante cigli
  const BrickRows = 5;
  const BrickColumns = 10;
  const BrickWidth = 50;
  const BrickHeight = 20;
  const BrickDistHorizontal = 30;
  const BrickDistVertical = 15;

  //konstante palice
  const PaddleWidth = 200;
  const PaddleHeight = 14;
  const PaddleSpeed = 10;

  //konstante lopte
  const BallSize = 10;
  const BallSpeedInitial = 5;
  const BallSpeedMaximal = 9;

  //fontovi
  const MainFont = 'bold 36px Helvetica';
  const SecondFont = 'italic bold 18px Helvetica';
  const ScoreFont = 'bold 18px Helvetica';
  const GameOverFont = 'bold 40px Helvetica';

  //boje redova cigli ko u opisu
  const BrickColours = [
    'rgb(153,51,0)',
    'rgb(255,0,0)',
    'rgb(255,153,204)',
    'rgb(0,255,0)',
    'rgb(255,255,153)',
  ];

  //boje kontrasta cigli za 3d efekt oko 60% rgb vrijednosti boja
  //tak sam za sivu koristio 155 umjesto 255 pa da omjeri budu isti
  const BrickShadeColours = [
    'rgb(92,31,0)',
    'rgb(155,0,0)',
    'rgb(155,92,122)',
    'rgb(0,155,0)',
    'rgb(155,155,92)',
  ];

  //dobi 2d kontext na canvasu
  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');

  // varijablie za pritisnute, rezultat, max rezultat
  let keys = new Set();
  let score = 0;
  let highScore = Number(localStorage.getItem('highScore') || 0);

  //varijable za objekte u igri
  let bricks = [];
  let paddle = {
    x: (CanvasWidth - PaddleWidth) / 2,
    y: CanvasHeight - 50,
    w: PaddleWidth,
    h: PaddleHeight,
  };
  let ball = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    s: BallSize,
    moving: false,
  };

  //kontrola stanja, postavljanje inicijalnog stana
  const STATES = { INITIAL: 0, RUN: 1, LOOSE: 2, WIN: 3 };
  let state = STATES.INITIAL;

  //reset postavlja sve nazad sve cigle i paddle na centar
  function resetLevel() {
    const totalWidth =
      BrickColumns * BrickWidth +
      BrickColumns * BrickDistHorizontal -
      BrickDistHorizontal;
    const initialXPosition = Math.floor((CanvasWidth - totalWidth) / 2);
    bricks = [];
    for (let row = 0; row < BrickRows; row++) {
      for (let column = 0; column < BrickColumns; column++) {
        bricks.push({
          x: initialXPosition + column * (BrickWidth + BrickDistHorizontal),
          y: 4 * BrickHeight + row * (BrickHeight + BrickDistVertical),
          w: BrickWidth,
          h: BrickHeight,
          color: BrickColours[row],
          shadeColor: BrickShadeColours[row],
          alive: true,
        });
      }
    }
    paddle.x = (CanvasWidth - PaddleWidth) / 2;
    ball.moving = false;
    placeBallOnPaddle();
  }

  // vrati lopticu gore, zaustavi je
  function placeBallOnPaddle() {
    ball.x = Math.floor(paddle.x + paddle.w / 2 - ball.s / 2);
    ball.y = Math.floor(paddle.y - ball.s - 1);
    ball.vx = 0;
    ball.vy = 0;
  }

  // ispali, 50/50 oce ljevo ili desno
  function launchBall() {
    const dir = Math.random() < 0.5 ? -1 : 1;
    ball.vx = (dir * BallSpeedInitial) / Math.SQRT2;
    ball.vy = -BallSpeedInitial / Math.SQRT2;
    ball.moving = true;
  }

  //vrati score na nula i resetiraj sve
  //stavi ovo u reset sve ak se sjetis sutra
  function newGame() {
    score = 0;
    resetLevel();
  }

  // genericki iscrtaj kvadrat
  function drawRectangle(x, y, w, h, fill, outline, context) {
    //napravi kvadrat outline boje
    context.fillStyle = outline;
    context.fillRect(x, y, w, h);
    //napravi manji main boje za 3d efekt
    context.fillStyle = fill;
    context.fillRect(x, y, w - 3, h - 3);
  }

  //loptica da kockica pase u kvadratno crtanje
  function drawSquare(x, y, s, fill, outline) {
    drawRectangle(x, y, s, s, fill, outline, context);
  }

  //provjeri jer se lopta i objekt dodiruju
  //vrati da/ne
  function checkIntersect(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  //logika odbijanja loptice
  function reflectBallFromBrick(rect) {
    //odredi gdje i koliko se preklapa da ubrzas lopticu ak je kut
    const overlapLeft = ball.x + ball.s - rect.x;
    const overlapRight = rect.x + rect.w - ball.x;
    const overlapTop = ball.y + ball.s - rect.y;
    const overlapBottom = rect.y + rect.h - ball.y;

    // odredi jel na ljevo ili desno, gore ili dolje
    const minX = Math.min(overlapLeft, overlapRight);
    const minY = Math.min(overlapTop, overlapBottom);

    //ako je razlika L/R U/D manja od 3 piksela tretiraj to ko uradac u kut
    const cornerHit = Math.abs(minX - minY) <= 3;
    //ako kut
    if (cornerHit) {
      //odbi u suprotnom smjeru i x i y
      ball.vx = -ball.vx;
      ball.vy = -ball.vy;
      //uvecaj brzinu ostavi capped
      const speed = Math.min(
        BallSpeedMaximal,
        // PITAGORAAA
        Math.hypot(ball.vx, ball.vy) * 1.25,
      );
      //slomi ubrzanje na komponente
      const n = speed / Math.hypot(ball.vx, ball.vy);
      ball.vx *= n;
      ball.vy *= n;
      return;
    }
    //ako ne kut i udario stranu
    if (minX < minY) {
      ball.vx = -ball.vx;
    }
    // ako ne kut i udario gore dolje
    else {
      ball.vy = -ball.vy;
    }
  }

  //azuriranje stanja pokreni svaki frame
  function update() {
    //micanje ljevo desno
    if (keys.has('ArrowLeft') || keys.has('a')) paddle.x -= PaddleSpeed;
    if (keys.has('ArrowRight') || keys.has('d')) paddle.x += PaddleSpeed;
    //limitacija na rubovima
    paddle.x = Math.max(0, Math.min(CanvasWidth - paddle.w, paddle.x));
    //ako nije ispaljeno al krece se L/D zadrzi je na palici
    if (!ball.moving) {
      placeBallOnPaddle();
    }

    //ak se krece pomakni je
    if (ball.moving) {
      ball.x += ball.vx;
      ball.y += ball.vy;

      //odbi zid
      if (ball.x <= 0) {
        ball.x = 0;
        ball.vx = -ball.vx;
      }
      //odbij zid
      if (ball.x + ball.s >= CanvasWidth) {
        ball.x = CanvasWidth - ball.s;
        ball.vx = -ball.vx;
      }
      //odbij strop
      if (ball.y <= 0) {
        ball.y = 0;
        ball.vy = -ball.vy;
      }

      //provjera preklapanja s palicom nakon pomaka
      if (
        checkIntersect(
          ball.x,
          ball.y,
          ball.s,
          ball.s,
          paddle.x,
          paddle.y,
          paddle.w,
          paddle.h,
        )
      ) {
        //fanci odbijanje od palice ako pogodi blizu sredini odbij prema gore, ako pogodi strane odbij vise u stranu
        //odredi di je pogodeno
        //dobio sam ideju za odredivanje mjesta udarca i mjenjanje kuta prema ovome:
        //https://observablehq.com/@embracelife/breakout-bounce-the-ball-on-the-paddle
        //orginalna ideja je bila samo -ball.vy i samo odbijanje al onda je monotonije i iskljucivo udarci pod 45 stupnjeva
        const hitPossition = (ball.x + ball.s / 2 - paddle.x) / paddle.w - 0.5;
        //odredi totalnu brzinu
        const speed = Math.min(BallSpeedMaximal, Math.hypot(ball.vx, ball.vy));
        //odredi kut 120 stupnjeva * +- [-0.5, 0.5] daje opciju do 60 stupnjeva odbijanja u bilo kojem smjeru ovisno o pogotku
        //na lijevu ili desnu stranu
        const angle = (-2 * Math.PI / 3) * hitPossition;
        //promjeni brzine loptice tako da se odbije
        ball.vx = speed * Math.sin(angle);
        ball.vy = -Math.abs(speed * Math.cos(angle));
        //pomakni je mrvicu iznad da ne sudara se neocekivano s palicom
        ball.y = paddle.y - ball.s - 1;
      }

      //provjeri sudaranje za svaku ciglu
      for (const brick of bricks) {
        //skipaj mrtve
        if (!brick.alive) continue;
        if (
          checkIntersect(ball.x, ball.y, ball.s, ball.s, brick.x, brick.y, brick.w, brick.h)
        ) {
          //ako je pogodio ubi ciglu, dodaj rezultat, odbij od cigle
          brick.alive = false;
          score += 1;
          reflectBallFromBrick(brick);
          break;
        }
      }

      //ako je ispod igre zavrsi igru
      if (ball.y > CanvasHeight) {
        state = STATES.LOOSE;
        if (score > highScore) {
          highScore = score;
          localStorage.setItem('highScore', String(highScore));
        }
      }

      //ako je pobjedio  zavrsi igru
      if (bricks.every((brick) => !brick.alive)) {
        state = STATES.WIN;
        if (score > highScore) {
          highScore = score;
          localStorage.setItem('highScore', String(highScore));
        }
      }
    }
  }

  //iscrtaj sve
  function draw() {
    //ocisti sve unutar cijelog kvadrata da eliminira ghosting
    context.clearRect(0, 0, CanvasWidth, CanvasHeight);

    //nacrtaj svaku ciglu
    for (const brick of bricks) {
      if (!brick.alive) continue;
      drawRectangle(
        brick.x,
        brick.y,
        brick.w,
        brick.h,
        brick.color,
        brick.shadeColor,
        context,
      );
    }

    //nacrtaj palicu
    drawRectangle(
      paddle.x,
      paddle.y,
      paddle.w,
      paddle.h,
      'rgb(255,255,255)',
      'rgb(155,155,155)',
      context,
    );

    //nacrtaj lopticu
    drawSquare(ball.x, ball.y, ball.s, 'rgb(255,255,255)', 'rgb(155,155,155)');

    //gornji ljevi score bijele boje
    context.fillStyle = '#ffffff';
    context.font = ScoreFont;
    context.textAlign = 'left';
    context.textBaseline = 'top';
    context.fillText(`Score: ${score}`, 20, 20);

    //bornji desni High score iste boje
    context.textAlign = 'right';
    context.fillText(`High: ${highScore}`, CanvasWidth - 100, 20);

    //ispisi pocetno stanje
    if (state === STATES.INITIAL) {
      context.fillStyle = '#ffffff';
      context.font = MainFont;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('BREAKOUT', CanvasWidth / 2, CanvasHeight / 2);
      context.font = SecondFont;
      context.fillText(
        'Press SPACE to begin',
        CanvasWidth / 2,
        // nacin na koji sam dosao do 29 je tako da sam podizao do 19 dok se nisu spojili tekstovi tj.
        // bili udaljeni 0px i onda dodo 10 ¯\_(ツ)_/¯ nadam se da je to okej
        CanvasHeight / 2 + 29,
      );
    }
    //ispisi gubitnicko stanje
    if (state === STATES.LOOSE) {
      context.fillStyle = 'rgb(255,255,0)';
      context.font = GameOverFont;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('GAME OVER', CanvasWidth / 2, CanvasHeight / 2);
    }
    //ispisi pobjednicko stanje
    if (state === STATES.WIN) {
      context.fillStyle = 'rgb(255,255,0)';
      context.font = GameOverFont;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('YOU WIN', CanvasWidth / 2, CanvasHeight / 2);
    }
  }

  //ako igra tece azuriraj sve, uvijek iscrtavaj
  function frame() {
    if (state === STATES.RUN) {
      update();
    }
    draw();
    //ponovno zovi frame
    requestAnimationFrame(frame);
  }

  //key press handeler, ovisno o stanju mijenja sto se dogodi na pritisak space gumba
  addEventListener('keydown', (pressed) => {
    if (pressed.key === ' ') {
      if (state === STATES.INITIAL) {
        newGame();
        state = STATES.RUN;
        launchBall();
      } else if (state === STATES.LOOSE || state === STATES.WIN) {
        newGame();
        state = STATES.RUN;
      } else if (state === STATES.RUN && !ball.moving) {
        launchBall();
      }
      //gasi tipicno ponasane spacea na stranici
      pressed.preventDefault();
    }
    keys.add(pressed.key);
  });
  addEventListener('keyup', (pressed) => {
    keys.delete(pressed.key);
  });

  //zapocni game
  newGame();
  state = STATES.INITIAL;
  frame();
})();
