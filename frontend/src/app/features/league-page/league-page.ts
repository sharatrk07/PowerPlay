import { httpResource } from '@angular/common/http';
import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeagueTeam } from '../../core/league.models';

@Component({
  selector: 'app-league',
  imports: [RouterLink],
  templateUrl: './league-page.html',
  styleUrl: './league-page.css',
})
export class LeaguePage {
  readonly league = httpResource<LeagueTeam[]>(() => '/api/v1/league');
  readonly teams = computed(() => (this.league.hasValue() ? this.league.value() : []));
}
