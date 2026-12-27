import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEAGUES, LeagueTeam } from '../../core/league.models';

@Component({
  selector: 'app-league',
  imports: [RouterLink],
  templateUrl: './league-page.html',
  styleUrl: './league-page.css',
})
export class LeaguePage {
  readonly league = httpResource<LeagueTeam[]>(() => '/api/v1/league');
  /** From the address, for example /t20?country=au. India when nothing is said. */
  readonly country = input<string>();
  readonly australia = computed(() => this.country() === 'au');
  readonly current = computed(() => LEAGUES[this.australia() ? 1 : 0]);
  readonly teams = computed(() =>
    (this.league.hasValue() ? this.league.value() : []).filter(
      (t) => t.country === (this.australia() ? 'AU' : 'IN'),
    ),
  );
}
