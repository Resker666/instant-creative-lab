"""Enumerate command sequences, physically distinct paths and warning-aware play."""
from collections import Counter
from itertools import product

FIXED=(1,0,2,1)

def follow(commands):
    lane=1
    path=[]
    for d in commands:
        lane=min(2,max(0,lane+d))
        path.append(lane)
    return tuple(path)


def clear(path,hazards):
    return all(x!=bad for x,bad in zip(path,hazards))


def reactive(hazards):
    lane=1
    path=[]
    for hazard in hazards:
        if lane==hazard:
            lane=0 if lane==1 else 1
        path.append(lane)
    return tuple(path)


def main():
    paths=Counter(follow(x) for x in product((-1,0,1),repeat=4))
    winners={path:count for path,count in paths.items() if clear(path,FIXED)}
    moves={sum(a!=b for a,b in zip((1,)+p,p)) for p in winners}
    counts=sum(paths.values()),len(paths),sum(winners.values()),len(winners)
    assert counts==(81,41,12,8) and moves=={3}
    print('Commands / distinct paths / winning commands / winning paths:',*counts)
    print('Winning paths and numbers of corresponding input sequences:')
    for path,n in winners.items():
        print(path,n)
    hazards=list(product(range(3),repeat=4))
    reactive_wins=sum(clear(reactive(h),h) for h in hazards)
    stationary_wins=sum(clear((1,1,1,1),h) for h in hazards)
    assert (reactive_wins,stationary_wins)==(81,16)
    print('All 81 possible hazard schedules. Reactive wins:',reactive_wins,
          'stationary wins:',stationary_wins)

if __name__=='__main__':
    main()
