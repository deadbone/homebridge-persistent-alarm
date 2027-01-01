# Restart recovery

The plugin restores each alarm independently. If one fails, check its ID in the Homebridge log. Other alarms continue to load.

Future deadlines keep their original dates. The scheduler checks the system clock at least every 30 seconds while waiting for an absolute deadline. Only [missed triggers](Missed-triggers.md) have a 60-second startup delay.

Active sensors resume immediately until their saved end time. Expired sensors return to OFF. When motion starts, the plugin schedules the reset before saving so a failed write cannot prevent the timer from running.

## Français

Le plugin restaure chaque alarme séparément. Si une restauration échoue, le journal Homebridge indique l’identifiant concerné. Le chargement des autres alarmes continue.

Les échéances futures conservent leurs dates initiales. Le planificateur vérifie l’horloge système au moins toutes les 30 secondes en attendant une échéance absolue. Seuls les [déclenchements manqués](Missed-triggers.md) attendent 60 secondes au démarrage.

Les détecteurs actifs reprennent immédiatement jusqu’à leur date de fin enregistrée. Les détecteurs expirés repassent à OFF. Le plugin programme l’extinction dès le début du mouvement, avant la sauvegarde, pour qu’une erreur d’écriture ne bloque pas la minuterie.
