import { randInt } from './rng';
import { sfx } from './sound';
import { button, el, wait } from './ui';

const BALL = [
    'It is certain',
    'Without a doubt',
    'Yes, definitely',
    'You may rely on it',
    'As I see it, yes',
    'Most likely',
    'Outlook good',
    'Signs point to yes',
    'Reply hazy, try again',
    'Ask again later',
    'Better not tell you now',
    'Cannot predict now',
    'Concentrate and ask again',
    "Don't count on it",
    'My reply is no',
    'My sources say no',
    'Outlook not so good',
    'Very doubtful'
];

const MOVES = ['Rock', 'Paper', 'Scissors'] as const;

export function mountOracle(host: HTMLElement): void {
    // Magic 8-ball
    const ballCard = el('div', 'rp-card rp-table');
    const ball = el('div', 'rp-eight');
    const window8 = el('div', 'rp-eight-window');
    const answer = el('span', 'rp-eight-answer is-eight', '8');
    window8.appendChild(answer);
    ball.appendChild(window8);
    const shake = async (): Promise<void> => {
        if (ball.classList.contains('is-shaking')) return;
        sfx.prime();
        sfx.rattle();
        answer.classList.remove('show');
        answer.classList.add('is-eight');
        answer.textContent = '8';
        ball.classList.add('is-shaking');
        await wait(1100);
        ball.classList.remove('is-shaking');
        answer.textContent = BALL[randInt(BALL.length)] as string;
        answer.classList.remove('is-eight');
        answer.classList.add('show');
        sfx.ding();
    };
    ball.tabIndex = 0;
    ball.setAttribute('role', 'button');
    ball.setAttribute('aria-label', 'Magic 8-ball: shake to get an answer');
    ball.addEventListener('click', () => void shake());
    ball.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            void shake();
        }
    });
    ballCard.append(
        el('span', 'rp-label-top', 'MAGIC 8-BALL'),
        ball,
        button('Ask the ball', 'btn-action-primary', () => void shake()),
        el('p', 'rp-muted', 'Think of a yes or no question, then shake.')
    );

    // Yes / No
    const yn = el('div', 'rp-card rp-table');
    const ynOut = el('div', 'rp-yn', '?');
    const ynBtn = button('Yes or no?', 'btn-action-primary', () => {
        void (async (): Promise<void> => {
            ynBtn.disabled = true;
            sfx.prime();
            for (let i = 0; i < 16; i++) {
                ynOut.textContent = i % 2 === 0 ? 'YES' : 'NO';
                ynOut.className = `rp-yn ${i % 2 === 0 ? 'is-yes' : 'is-no'}`;
                sfx.tick();
                await wait(50 + i * i * 1.6);
            }
            const yes = randInt(2) === 0;
            ynOut.textContent = yes ? 'YES' : 'NO';
            ynOut.className = `rp-yn ${yes ? 'is-yes' : 'is-no'} pop`;
            sfx.ding();
            ynBtn.disabled = false;
        })();
    });
    yn.append(el('span', 'rp-label-top', 'YES OR NO'), ynOut, ynBtn);

    // Rock paper scissors
    const rps = el('div', 'rp-card rp-table');
    const rpsOut = el('div', 'rp-detail', 'Choose your move');
    const rpsRow = el('div', 'rp-row rp-rps');
    const score = { win: 0, lose: 0, tie: 0 };
    const scoreEl = el('div', 'rp-muted');
    for (const mine of MOVES) {
        rpsRow.appendChild(
            button(mine, 'btn-action-pill', () => {
                const theirs = MOVES[randInt(3)];
                let res = 'Tie';
                if (mine !== theirs)
                    res =
                        (mine === 'Rock' && theirs === 'Scissors') ||
                        (mine === 'Paper' && theirs === 'Rock') ||
                        (mine === 'Scissors' && theirs === 'Paper')
                            ? 'You win'
                            : 'You lose';
                if (res === 'You win') score.win++;
                else if (res === 'You lose') score.lose++;
                else score.tie++;
                rpsOut.textContent = `${mine} vs ${theirs} · ${res}`;
                scoreEl.textContent = `Wins ${score.win} · Losses ${score.lose} · Ties ${score.tie}`;
                sfx.click();
            })
        );
    }
    rps.append(el('span', 'rp-label-top', 'ROCK PAPER SCISSORS'), rpsRow, rpsOut, scoreEl);

    host.append(ballCard, yn, rps);
}
