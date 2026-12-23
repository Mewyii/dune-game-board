import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { SettingsService } from 'src/app/services/settings.service';
import { Effect, StructuredConversionEffect } from 'src/app/types';

@Component({
  selector: 'app-techboard',
  templateUrl: './techboard.component.html',
  styleUrls: ['./techboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TechboardComponent implements OnInit, OnDestroy {
  private settingsService = inject(SettingsService);

  @Input() useTechTiles = false;
  @Input() mode!: 'board' | 'game';

  techReplacementEffects: Effect[] = [];

  private subscription?: Subscription;

  ngOnInit(): void {
    this.subscription = this.settingsService.gameContent$.subscribe((gameContent) => {
      this.techReplacementEffects = getFlatConversionEffects(gameContent.techReplacementConversion);
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }
}

function getFlatConversionEffects(conversion: StructuredConversionEffect | undefined): Effect[] {
  if (!conversion) {
    return [];
  }

  return [
    ...conversion.effectCosts.effectRewards,
    { type: conversion.type },
    ...conversion.effectConversionRewards.effectRewards,
  ];
}
