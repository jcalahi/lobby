import random

from lobby.store.players import Player

type Spot = list[Player]

GAME_SIZE = 4


def group_into_spots(players: list[Player]) -> list[Spot]:
    waiting = [player for player in players if not player.sitting_out]
    spots: list[Spot] = []
    placed: set[int] = set()

    for player in waiting:
        if player.id in placed:
            continue

        partner = [other for other in waiting if other.id == player.partner_id]
        spot = [player] + partner
        spots.append(spot)
        placed.update(member.id for member in spot)

    return spots


def pick_next_game(spots: list[Spot]) -> list[Spot]:
    picked: list[Spot] = []
    open_places = GAME_SIZE

    for spot in spots:
        if len(spot) <= open_places:
            picked.append(spot)
            open_places -= len(spot)

    return picked


def split_teams(spots: list[Spot]) -> tuple[list[Player], list[Player]]:
    shuffled = random.sample(spots, len(spots))
    shuffled.sort(key=len, reverse=True)
    players = [player for spot in shuffled for player in spot]
    return players[:2], players[2:]
