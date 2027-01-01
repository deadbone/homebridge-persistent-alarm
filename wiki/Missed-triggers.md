# Missed triggers

If a schedule is already due when Homebridge starts, the plugin waits 60 seconds for the home hub to reconnect. It then emits one motion event for all occurrences due by that time and keeps the original repeat cadence. Reset cancels the pending event. Starting a new schedule replaces it.

For example, if the alarm repeats every minute and Homebridge restarts at 08:02:30 after missing 08:01 and 08:02, the plugin emits one event at 08:03:30. This includes the 08:03 occurrence. The next deadline remains 08:04 if repetitions remain.

## Français

Si une alarme est déjà arrivée à échéance au démarrage de Homebridge, le plugin attend 60 secondes pour laisser le concentrateur se reconnecter. Il émet ensuite un seul événement de mouvement pour toutes les échéances écoulées et conserve la cadence initiale des répétitions. Reset annule ce rattrapage. Une nouvelle programmation le remplace.

Par exemple, une alarme se répète chaque minute. Si Homebridge redémarre à 08:02:30 après avoir manqué 08:01 et 08:02, le plugin émet un seul événement à 08:03:30, qui couvre aussi 08:03. La prochaine échéance reste fixée à 08:04 s’il reste des répétitions.
