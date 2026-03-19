# Sherleak

Sherleak is a browser-based XS-Leak comparison tool for testing whether two URLs produce distinguishable side-channel behavior in the same browser. It runs the full supported leak check set against URL A and URL B, then highlights techniques that can observe a difference.


Thanks to the creators of [RUB-NDS/xsinator.com](https://github.com/RUB-NDS/xsinator.com) for the original leak JavaScript code used in this project.


## How to Run

1. Start the stack with `docker compose up --build -d`.
1. Open `http://localhost/` in your browser.

## How to Use

1. Enter the first target in `URL A` and the second target in `URL B`.
1. Click `Run All Checks` to execute the full supported XS-Leak set against both URLs.
1. Review the results table and focus on rows marked as different, which indicate observable behavior that can distinguish the two endpoints.

![](screenshot.png)