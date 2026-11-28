import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';

import { EffectRewardType } from 'src/app/types';

interface HomeworldUpgrade {
  rewardType: EffectRewardType;
  upgradeCount: number;
  initialAmount: number;
}

@Component({
  selector: 'dune-homeworld-tile',
  templateUrl: './homeworld-tile.component.html',
  styleUrls: ['./homeworld-tile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class HomeworldTileComponent implements OnInit {
  public upgrades: HomeworldUpgrade[] = [
    { rewardType: 'persuasion', initialAmount: 1, upgradeCount: 2 },
    { rewardType: 'solari', initialAmount: 2, upgradeCount: 2 },
    { rewardType: 'troop', initialAmount: 1, upgradeCount: 2 },
    { rewardType: 'water', initialAmount: 0, upgradeCount: 2 },
  ];

  public planetColors = [this.getRandomDegree(), this.getRandomDegree(), this.getRandomDegree(), this.getRandomDegree()];

  public showTiles = true;

  constructor() {}

  ngOnInit(): void {}

  public getRandomDegree() {
    return Math.floor(Math.random() * 360) + 1;
  }
}

