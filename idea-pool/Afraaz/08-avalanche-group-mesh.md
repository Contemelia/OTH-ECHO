# The first ten minutes after an avalanche

**Owner:** Afraaz
**Status:** raw (alpine set)

## The 2026 problem
After a burial the companions are the rescue: a 1981–2020 study (Eurac and WSL) found survival is 91% if the victim is dug out within 10 minutes, but drops to 31% between 10 and 30 minutes. Companion rescue took about 10 minutes on average, against 90 for organised teams. In those minutes the group has to search, probe, dig and call for help at the same time, by shouting at each other.

## The 2036 vision
The group's devices coordinate for them. The moment a beacon switches to search, the group's phones form a network: the emergency call goes out automatically with the position and the number buried, roles are handed out by voice ("you probe, you two dig, you keep searching"), and the incoming helicopter already sees the search on its map.

Nobody has to stop searching to make a phone call.

## Proof of concept for today
- Three or four phones (or browser tabs) as group members on a shared map.
- One switches to "search"; the others receive voice instructions (ElevenLabs) and their roles.
- n8n sends a mock alert to a "control centre" screen with position, time since burial and number buried.

## Already exists?
Avalanche beacons and emergency apps exist separately. We found nothing that coordinates the group itself. Caveat: we found no study on how groups communicate during a rescue, so the "shouting" point is reasoning, not data.

## Sources
- https://eurac.edu/en/magazine/avalanches-percentage-of-survivors-up-by-ten-percent-since-1994
- https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2824053
