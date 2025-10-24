## STEP 1:
Implement views that show the progress table in the dashboard and the add goal button and form. 
- make sure to use the relevant clients in frontend/src/client/ and available components if.
- updates views and hooks to correctly consume from the backend.
- Create a build to see if ther are any error and solve them.

## STEP 2:
For all the views update the ActivityCalendar to display all goals in the rows and the days/weeks in the columns. so the number of rows will match the number of goals. Each row will be assigned to their corresponding goal and each column wil correspont to to a week day and a month
| Goals        | September 2025                                                                 | October 2025                                                                  |
|--------------|---------------------------------------------------------------------------------|-------------------------------------------------------------------------------|
|              | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | ... | 30 | 1 | 2 | 3 | 4 | 5 | 6 | ... | 31 |
| Goal 1       |   |   |   |   |   |   |   |   |   |    | ... |    |   |   |   |   |   |   | ... |    |
| Goal 2       |   |   |   |   |   |   |   |   |   |    | ... |    |   |   |   |   |   |   | ... |    |
| Goal 3       |   |   |   |   |   |   |   |   |   |    | ... |    |   |   |   |   |   |   | ... |    |


## STEP 3:
Make the ActivityCalendar clickable so the user can check a goal as done completed for a determined day.

## STEP 4:
Add some separators between weeks in the activity calendar so the user can know wich cell correspond to which week. Also add Mon, Tue, Wed, Thu, Fri, Sat, Sun, headers vertically between the cells and the month headers.

## STEP 5:
Make the activity calendar cells toggleable, if a cell is colored and I click it it should be toggled.

## STEP 6:
For daily view show only the last 2 months, for weekly view show all weeks in a year where each cell is labeled with the date of the first day of that  week. and is colored with the intensity of completed days/target count.

##RULES:
1. Make sure to plan the tasks first before executing anything
2. wait for confirmation befor executing them.