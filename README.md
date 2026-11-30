# The Halcyon

**A 3D, game-style simulation of a 54-floor luxury hotel on Central Park South.** Pick a department, run it as its head, and watch the whole hotel work: staff moving floor to floor, guests and VIPs arriving at the door, and day-to-day problems landing in your queue in real time.

**[▶ Open the live simulation](https://centerdata27.github.io/the-halcyon/)**

![The Halcyon tower on Central Park South at night](docs/tower.jpg)

---

## What it is

The Halcyon is a fictional five-star hotel built to simulate real hotel operations. It is the fourth piece of my Forward Deployed Engineering portfolio, and the place where my other tools meet a working hotel:

| Tool | Role in the simulation |
|---|---|
| [**InTell**](https://github.com/centerdata27/intell-guest-requests) | Guest requests arrive in the guests' own words (English or Spanish) and are routed to the right team |
| [**Playbook**](https://github.com/centerdata27/playbook-service-desk) | Staff tickets are categorized and every ticket gets a suggested fix with step-by-step instructions |
| [**Switchboard**](https://github.com/centerdata27/switchboard-hotel-integrations) | System and interface failures (PMS, locks, POS, building systems) raise alerts on their own |

Everything runs in the browser. The routing, fixes and staffing are simulated in the page, so no backend or API keys are needed.

## Features

**The building**
- 54 floors plus two basement levels, with Central Park, the lake, the skating rink and the Manhattan skyline around it
- 244 rooms: 228 deluxe rooms, 12 master suites and 4 presidential suites
- Every department in its own office, from the data center and security command center in the basement to executive offices on 53
- Aurelia Restaurant on 36 and the Grand Ballroom on 37, both facing the park; the Sky Bar and Club Lounge on 54
- Click any floor to lift the floors above it away and see inside
- Day and night follow the hotel clock

**Choose your department**

![Choosing a department](docs/departments.jpg)

| Department | You play | Scenarios |
|---|---|---|
| Information Technology | Director of IT | 115 |
| Engineering | Director of Engineering | 22 |
| Housekeeping | Executive Housekeeper | 20 |
| Front Office | Front Office Manager | 20 |
| Food & Beverage | Director of Food & Beverage | 20 |
| Security | Director of Security | 20 |
| Human Resources | Director of Human Resources | 21 |

Each department has its own team, office, operations console and scenario library. IT alone covers Wi-Fi and network outages, door locks and key cards, the PMS and night audit, POS and payments, phones, accounts, printers, servers and backups, cybersecurity, CCTV, event AV, system interfaces and VIP suite prep.

**Run it on automation or by hand**
- **Automation on:** Playbook applies the fix and dispatches the nearest free team member
- **Manual:** you choose the fix from three options; wrong calls cost time and guest satisfaction, and you can ask Playbook for a hint
- Your team walks to the elevators, rides to the floor, fixes the problem on site and returns to base
- KPIs: open tickets, time to fix, SLA, guest score, first-time fix rate

![A ticket in the IT office](docs/it-office-ticket.jpg)

**A living hotel**
- 33 staff work across the building on their own: room attendants cleaning room after room, in-room dining and bell runs, security patrols, engineering rounds, banquet and restaurant service
- Doormen, a bell attendant, cars at the curb and guests walking in to check in
- People come and go: staff are hired, resign and are let go, and your own team turns over with new hires arriving from HR
- An employee lunch room that fills up at lunch, with an Employees of the Month wall that updates every month

**VIPs and special guests**
- A head of state with a motorcade and security detail, royalty, a celebrity under an alias with paparazzi at the door, the owners' family, honeymooners, a long-time returning guest and guests who need special care
- Gold stars on the tower and gold rings in their rooms; a VIPs tab with arrival times and preferences
- Problems in a VIP's room are tagged VIP and raised one priority level

![VIPs tab and a presidential suite](docs/vips-presidential-suite.jpg)

![Aurelia Restaurant on floor 36 overlooking Central Park](docs/restaurant-floor-36.jpg)

## Run it locally

No build step. Clone the repo and serve the folder:

```bash
git clone https://github.com/centerdata27/the-halcyon.git
cd the-halcyon
python3 -m http.server 8000
# open http://localhost:8000
```

## How it's built

- **three.js r147** (from a CDN) for the 3D scene; plain JavaScript, HTML and CSS otherwise
- `index.html`: page layout and styling
- `sim.js`: the building, city, interiors, people, routing, tickets, staffing and VIP systems
- `scenarios.js`: the IT scenario library
- `depts.js`: the other departments, their teams and scenario libraries

Scenarios are one line each, so adding new ones is easy:

```
category | title | reported by | location | priority | minutes | system | report | correct fix | steps | busy hours | responder | follow-on issues
```

`reported by` decides the channel: `guest` comes through InTell, `monitor` comes through Switchboard, and a department name comes through Playbook.

## Controls

- Click a floor on the tower, or pick one in the Floors list, to go inside; use ‹ › or the arrow keys to move between floors
- Drag to orbit, scroll to zoom; click people to see who they are and what they're doing
- **Entrance** flies to the front door; **Tower** returns to the full view
- Space pauses; 1×, 4× and 12× change the speed

---

The Halcyon is a fictional hotel. All guests, staff and incidents are simulated.

Built by **Kevin Delacruz** · [LinkedIn](https://www.linkedin.com/in/kdela3)
