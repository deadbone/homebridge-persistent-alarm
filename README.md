<p align="center">
  <img src="assets/plugin-icon.png" alt="Persistent Alarm icon" width="256" height="256">
</p>

# homebridge-persistent-alarm

[![Certified by Homebridge](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/homebridge/plugins/latest/assets/badges/homebridge-persistent-alarm.json&style=for-the-badge&logo=homebridge&logoColor=white)](https://github.com/homebridge/plugins/wiki/Certified-by-Homebridge)

## English

## Overview

Homebridge Persistent Alarm creates HomeKit alarms that are scheduled from an absolute persisted date. A trigger switch starts or replaces a schedule, a motion sensor fires when the schedule is reached, and an optional cancel/reset switch is the only HomeKit control that cancels it.

## Documentation

Detailed documentation is available in the repository wiki:

- [Installation](wiki/Installation.md)
- [Configuration](wiki/Configuration.md)
- [HomeKit accessories](wiki/HomeKit-accessories.md)
- [Automation examples](wiki/Automation-examples.md)
- [Troubleshooting](wiki/Troubleshooting.md)

## Features

- Multiple independent alarms in one dynamic platform.
- Persistent `triggerAt` dates restored after Homebridge, HomeKit, Home hub, or Apple Home restarts.
- Repeat modes: once, fixed count, and until cancelled.
- Stable cadence based on the previous theoretical trigger time.
- Mandatory trigger switch and motion sensor, optional cancel/reset switch.
- Optional countdown accessory for the active schedule's remaining duration.
- Stable UUIDs based on the alarm ID and accessory role.
- No telemetry.

## Compatibility

- Check `engines` in [`package.json`](https://github.com/deadbone/homebridge-persistent-alarm/blob/main/package.json) for supported Homebridge and Node.js releases. Use a Node.js release supported by your Homebridge installation.

## Installation

Install the plugin, add the `PersistentAlarm` platform, then create one or more alarms.

## Homebridge UI installation

Search for `homebridge-persistent-alarm` in Homebridge UI and install it. The plugin provides `config.schema.json` for guided configuration.

## npm installation

```sh
npm install -g homebridge-persistent-alarm
```

## Local development installation

```sh
npm install
npm run build
npm link
```

## Homebridge UI configuration

Each alarm needs a stable `id`, a HomeKit `name`, `delay`, `motionDurationSeconds`, and `repeatMode`. The total delay must be greater than zero.

The plugin logs and skips invalid entries, keeping their cached accessories and saved schedules. For duplicate IDs, the first valid entry runs. If an ID cannot be identified, cleanup waits until the configuration is corrected.

Duration fields are split for easier Homebridge UI entry:

```json
{
  "delay": {
    "hours": 4,
    "minutes": 0,
    "seconds": 0
  }
}
```

## Example configuration

```json
{
  "platform": "PersistentAlarm",
  "name": "Persistent Alarm",
  "debug": false,
  "alarms": [
    {
      "id": "washing-machine",
      "name": "Washing Machine Reminder",
      "delay": {
        "hours": 4,
        "minutes": 0,
        "seconds": 0
      },
      "motionDurationSeconds": 10,
      "repeatMode": "count",
      "repeatCount": 3,
      "homekitExposure": {
        "cancelSwitch": true,
        "remainingTime": false
      },
      "accessoryNames": {
        "trigger": "Start Washing Machine Reminder",
        "motion": "Washing Machine Reminder Due",
        "reset": "Cancel Washing Machine Reminder",
        "countdown": "Washing Machine Time Remaining"
      }
    }
  ]
}
```

## HomeKit accessories

For each alarm, the plugin exposes a trigger switch, a motion sensor, and by default a cancel/reset switch. The trigger switch is a momentary button. It is not an armed-state indicator.

Set `homekitExposure.remainingTime` to `true` to expose an additional countdown accessory. It uses a HomeKit valve service so apps that show `Remaining Duration`, such as Eve, can display the seconds remaining before the next scheduled trigger. The accessory is status-only for this plugin: changing its Active or Set Duration controls from a HomeKit app does not start, cancel, or reschedule the alarm.

Use `accessoryNames` to override the generated HomeKit names for individual accessories. Supported fields are `trigger`, `motion`, `reset`, and `countdown`. These are display names only; UUIDs remain based on the stable alarm `id` and accessory role.

## Baseline behavior

If the delay is 4 hours and the user turns the trigger switch ON at 08:32, the plugin stores an absolute trigger date for 12:32. The trigger switch returning OFF, either automatically or manually, does not cancel the alarm. Only the cancel/reset switch cancels the alarm.

## Persistent scheduling

The persisted state stores ISO dates, repeat settings captured when the schedule was created, and completed trigger counts. Running schedules keep their captured delay and repeat mode. New trigger switch activations use the current configuration.

## Restart recovery

Future triggers are restored from persisted absolute dates. If the motion sensor was active before shutdown and `sensorActiveUntil` is still in the future, the sensor is restored to Motion Detected until that date. A restoration error is logged for the affected alarm and the others continue to load.

## Missed triggers

If a schedule is already due when Homebridge starts, the plugin waits 60 seconds for the home hub to reconnect. It then emits one motion event for all occurrences due by that time and keeps the original repeat cadence. Reset cancels the pending event. Starting a new schedule replaces it.

## Repeat modes

- `once`: trigger once and stop.
- `count`: trigger `repeatCount` total times, including the first one.
- `infinite`: repeat until cancel/reset is used.

## Cancel and reset

The cancel/reset switch cancels the next trigger, stops repetitions, clears active motion, removes persisted dates, and resets completed triggers to `0`. Hiding this accessory does not remove the internal reset logic.

## HomeKit exposure

`homekitExposure.cancelSwitch` controls whether the cancel/reset switch is visible. `homekitExposure.remainingTime` controls whether the countdown accessory is visible. The trigger switch and motion sensor cannot be hidden.

## UUID stability and renaming

Accessory UUIDs are based on a plugin namespace, alarm ID, and role. Renaming an alarm or reordering alarms does not recreate HomeKit accessories. Changing the stable `id` intentionally creates new accessories and state.

## Automation examples

- Start a washing machine reminder by turning the trigger switch ON.
- Run a HomeKit automation when the motion sensor detects motion.
- Cancel a pending reminder by turning the reset switch ON.

Example: a 30 minute repeating reminder until reset:

```json
{
  "id": "laundry-repeat",
  "name": "Laundry Repeat Reminder",
  "delay": {
    "hours": 0,
    "minutes": 30,
    "seconds": 0
  },
  "motionDurationSeconds": 10,
  "repeatMode": "infinite"
}
```

## Troubleshooting

If an alarm does not fire, check that the alarm ID is unique, `delay` is greater than zero, and Homebridge has write access to its persistence directory. Enable `debug` for more operational logs.

## Security and privacy

The plugin stores only alarm IDs, ISO dates, repeat settings, and counters. It does not store secrets, call external services, or collect telemetry.

## Support

If this plugin is useful to you, you can support its maintenance through:

- [GitHub Sponsors](https://github.com/sponsors/deadbone)
- [Ko-fi](https://ko-fi.com/deadbone111019)

## Development

```sh
npm install
npm run lint
npm run build
```

## Testing

```sh
npm test
npm run verify:pack
```

## Publishing

Stable publishing is tag-based and uses npm Trusted Publishing through GitHub Actions. Do not publish stable releases without an explicit release decision. To check which stable version npm currently serves under `latest`, run:

```sh
npm view homebridge-persistent-alarm@latest version
```

## Beta versions

Pull requests from the same repository may publish beta builds with the `beta` dist-tag:

```sh
npm install -g homebridge-persistent-alarm@beta
```

## Scoped Homebridge plugin compatibility

The UUID namespace is stable so a future documented migration to `@homebridge-plugins/homebridge-persistent-alarm` can preserve HomeKit accessories.

## Homebridge certification

Homebridge [certified Persistent Alarm](https://github.com/homebridge/plugins/issues/1599) on January 2, 2027. Homebridge checks each new stable release automatically. The badge at the top of this page shows the latest result.

# Francais

## Presentation

Homebridge Persistent Alarm cree des alarmes HomeKit programmees avec une date absolue persistante. Un interrupteur declenche ou remplace une programmation, un detecteur de mouvement se declenche a l'heure prevue, et l'interrupteur optionnel d'annulation/reinitialisation est le seul controle HomeKit qui annule l'alarme.

## Documentation

La documentation detaillee est disponible dans le wiki du depot :

- [Installation](wiki/Installation.md)
- [Configuration](wiki/Configuration.md)
- [Accessoires HomeKit](wiki/HomeKit-accessories.md)
- [Exemples d'automatisations](wiki/Automation-examples.md)
- [Depannage](wiki/Troubleshooting.md)

## Fonctionnalites

- Plusieurs alarmes independantes dans une meme plateforme dynamique.
- Dates `triggerAt` persistantes restaurees apres redemarrage de Homebridge, HomeKit, du concentrateur Home ou de l'app Maison.
- Modes de repetition: une fois, nombre fixe, jusqu'a annulation.
- Cadence stable basee sur l'heure theorique precedente.
- Interrupteur de declenchement et detecteur de mouvement obligatoires, interrupteur reset optionnel.
- UUID stables bases sur l'ID d'alarme et le role de l'accessoire.
- Aucune telemetrie.

## Compatibilite

- Consultez `engines` dans [`package.json`](https://github.com/deadbone/homebridge-persistent-alarm/blob/main/package.json) pour connaître les versions de Homebridge et de Node.js prises en charge. Choisissez une version de Node.js compatible avec votre installation Homebridge.

## Installation

Installez le plugin, ajoutez la plateforme `PersistentAlarm`, puis creez une ou plusieurs alarmes.

## Installation avec Homebridge UI

Cherchez `homebridge-persistent-alarm` dans Homebridge UI. Le fichier `config.schema.json` fournit la configuration guidee.

## Installation npm

```sh
npm install -g homebridge-persistent-alarm
```

## Installation locale de developpement

```sh
npm install
npm run build
npm link
```

## Configuration Homebridge UI

Chaque alarme demande un `id` stable, un `name`, `delay`, `motionDurationSeconds` et `repeatMode`. Le délai total doit être strictement positif.

Le plugin signale les erreurs dans le journal et ignore les entrées invalides en conservant leurs accessoires en cache et leurs programmations. En cas de doublon, il utilise la première entrée valide. Si un identifiant est illisible ou absent, le nettoyage attend la correction de la configuration.

Les champs de duree sont separes pour faciliter la saisie dans Homebridge UI:

```json
{
  "delay": {
    "hours": 4,
    "minutes": 0,
    "seconds": 0
  }
}
```

## Exemple de configuration

Voir l'exemple JSON de la section anglaise; les noms peuvent etre adaptes.

## Accessoires HomeKit

Chaque alarme expose un interrupteur de declenchement, un detecteur de mouvement et, par defaut, un interrupteur d'annulation/reinitialisation. L'interrupteur de declenchement est un bouton momentane. Ce n'est pas un indicateur d'armement.

Reglez `homekitExposure.remainingTime` sur `true` pour exposer un accessoire de compte a rebours supplementaire. Il utilise un service HomeKit de type valve afin que les apps qui affichent `Remaining Duration`, comme Eve, puissent afficher les secondes restantes avant le prochain declenchement programme. Cet accessoire est informatif pour ce plugin: modifier ses controles Active ou Set Duration depuis une app HomeKit ne demarre pas, n'annule pas et ne reprogramme pas l'alarme.

Utilisez `accessoryNames` pour remplacer les noms HomeKit generes pour chaque accessoire. Les champs disponibles sont `trigger`, `motion`, `reset` et `countdown`. Ce sont uniquement des noms d'affichage; les UUID restent bases sur l'`id` stable de l'alarme et le role de l'accessoire.

## Comportement de base demande

Avec un delai de 4 heures, si l'utilisateur active l'interrupteur a 08:32, le plugin stocke une date absolue pour 12:32. Le retour de l'interrupteur a OFF, automatique ou manuel, n'annule pas l'alarme. Seul l'interrupteur d'annulation/reinitialisation l'annule.

## Programmation persistante

L'etat persistant contient des dates ISO, les parametres de repetition captures au moment de la programmation, et le nombre de declenchements termines. Une programmation en cours conserve ses parametres captures.

## Recuperation apres redemarrage

Les declenchements futurs sont restaures depuis les dates absolues. Si le detecteur etait actif et que `sensorActiveUntil` est encore dans le futur, il revient immediatement a Motion Detected jusqu'a cette date. En cas d’erreur de restauration, le journal indique l’alarme concernée et le chargement des autres alarmes continue.

## Declenchements manques

Si une alarme est déjà arrivée à échéance au démarrage de Homebridge, le plugin attend 60 secondes pour laisser le concentrateur se reconnecter. Il émet ensuite un seul événement de mouvement pour toutes les échéances écoulées et conserve la cadence initiale des répétitions. Reset annule ce rattrapage. Une nouvelle programmation le remplace.

## Modes de repetition

- `once`: un seul declenchement.
- `count`: `repeatCount` declenchements au total.
- `infinite`: repetition jusqu'a annulation.

## Annulation et reinitialisation

Le switch reset annule le prochain declenchement, stoppe les repetitions, remet le detecteur a inactif, efface les dates persistantes et remet le compteur a `0`.

## Exposition HomeKit

`homekitExposure.cancelSwitch` permet de masquer le switch reset. `homekitExposure.remainingTime` permet de masquer ou afficher l'accessoire de compte a rebours. L'interrupteur de declenchement et le detecteur de mouvement ne peuvent pas etre masques.

## Stabilite des UUID et renommage

Les UUID dependent d'un namespace du plugin, de l'ID stable et du role. Renommer une alarme ou changer l'ordre ne recree pas les accessoires.

## Exemples d'automatisations

- Lancer un rappel de machine a laver via le switch de declenchement.
- Declencher une automatisation HomeKit quand le detecteur passe a Motion Detected.
- Annuler un rappel avec le switch reset.

Exemple: un rappel toutes les 30 minutes jusqu'au reset:

```json
{
  "id": "laundry-repeat",
  "name": "Rappel Linge",
  "delay": {
    "hours": 0,
    "minutes": 30,
    "seconds": 0
  },
  "motionDurationSeconds": 10,
  "repeatMode": "infinite"
}
```

## Depannage

Verifiez que l'ID est unique, que `delay` est superieur a zero, et que Homebridge peut ecrire dans son repertoire de persistance. Activez `debug` pour plus de logs.

## Securite et confidentialite

Le plugin stocke seulement des IDs d'alarme, dates ISO, parametres de repetition et compteurs. Il n'appelle aucun service externe et ne collecte pas de telemetrie.

## Soutenir

Si ce plugin vous est utile, vous pouvez soutenir sa maintenance via :

- [GitHub Sponsors](https://github.com/sponsors/deadbone)
- [Ko-fi](https://ko-fi.com/deadbone111019)

## Developpement

```sh
npm install
npm run lint
npm run build
```

## Tests

```sh
npm test
npm run verify:pack
```

## Publication

La publication stable se fait par tag et npm Trusted Publishing via GitHub Actions. Ne publiez pas de version stable sans decision explicite. Pour vérifier quelle version stable npm propose sous `latest`, exécutez cette commande :

```sh
npm view homebridge-persistent-alarm@latest version
```

## Versions beta

Les pull requests du meme depot peuvent publier des betas sous le dist-tag `beta`.

## Compatibilite avec les plugins Homebridge scopes

Le namespace UUID est stable pour permettre une future migration documentee vers `@homebridge-plugins/homebridge-persistent-alarm`.

## Certification Homebridge

Homebridge a [certifié Persistent Alarm](https://github.com/homebridge/plugins/issues/1599) le 2 janvier 2027. Chaque nouvelle version stable est vérifiée automatiquement. Le badge en haut de cette page affiche le dernier résultat.
