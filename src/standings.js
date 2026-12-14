// Standard scoring is zero-sum. Five neutral games temper small samples.
export function standings(players, statsFor, column='rating', direction=-1) {
  return players.map(player=>{
    const stats=statsFor(player.id);
    const {points,played,wins}=stats;
    return {...player,...stats,
      rating:played ? points/(played+5) : null,
      rate:played ? Math.round(wins/played*100) : 0
    };
  }).sort((a,b)=>{
    if(column==='rating'){
      if(!a.played || !b.played) return Number(!a.played)-Number(!b.played) || a.name.localeCompare(b.name);
      return (a.rating-b.rating)*direction || b.played-a.played || a.name.localeCompare(b.name);
    }
    const diff=column==='name'?a.name.localeCompare(b.name):a[column]-b[column];
    return diff*direction || a.name.localeCompare(b.name);
  });
}

export function ratingLabel(value) {
  return value===null?'—':value.toFixed(1);
}
