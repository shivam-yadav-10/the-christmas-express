import { randomBytes } from 'node:crypto';
import { realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { DEMO_TEAMS, demoTicket } from './demo-data.mjs';

/** Generate a separate high-entropy code for each physical demo ticket. */
export function generateTicketCodes() {
  const codes = {};
  for (const team of DEMO_TEAMS) {
    let code;
    do { code = randomBytes(8).toString('hex').toUpperCase(); } while (Object.values(codes).includes(code));
    codes[team.id] = code;
  }
  return codes;
}

/** Create, but never overwrite, a private printable manifest outside the project. */
export function writeTicketManifest(path, codes) {
  if (!path) throw new Error('Pass --manifest "<private path outside the project>" before seeding.');
  const requested = resolve(path);
  const absolute = join(realpathSync(dirname(requested)), basename(requested));
  const fromProject = relative(realpathSync(process.cwd()), absolute);
  if (fromProject !== '..' && !fromProject.startsWith(`..${sep}`) && !isAbsolute(fromProject)) throw new Error('The ticket manifest must be outside the project.');
  const rows = DEMO_TEAMS.map((team) => {
    const ticket = demoTicket(team);
    return [
      `TEAM: ${team.name}`,
      `LOCATION: ${team.ticketClue}`,
      `TICKET NUMBER: ${ticket.number}`,
      `COACH: ${ticket.coach}    SEAT: ${ticket.seat}    ROUTE: ${ticket.routeColour}`,
      `CHECK-IN CODE: ${codes[team.id].match(/.{4}/g).join('-')}`,
    ].join('\n');
  });
  const content = `PRIVATE ORGANIZER MANIFEST — keep away from players\nPrint each block as a ticket, place it in an envelope labeled with the team name at its assigned location.\nA new seed replaces every check-in code; discard older tickets.\n\n${rows.join('\n\n--------------------\n\n')}\n`;
  writeFileSync(absolute, content, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
  return absolute;
}
