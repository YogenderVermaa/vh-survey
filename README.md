# Survey Project

This project is a simple survey system.

It has:

- `survey_backend` - ASP.NET Core API for saving and managing survey data
- `village_survey` - village survey form
- `household_survey` - household survey form
- `survey_backend/wwwroot/admin` - admin page for managing data

## Requirements

Install these before running:

- .NET 8 SDK
- SQL Server or SQL Server Express

## Database

The backend uses this database connection:

```text
Server=localhost\SQLEXPRESS01;Database=SurveyProjectDb;Trusted_Connection=True
```

If your SQL Server name is different, update it in:

```text
survey_backend/appsettings.json
```

The database tables are created automatically when the backend starts.

## Run Backend

Open terminal in the project folder and run:

```bash
cd survey_backend
dotnet restore
dotnet run
```

After running, check the terminal for the backend URL.

Common URLs are:

```text
https://localhost:5001
http://localhost:5000
```

## Open Pages

Admin page:

```text
https://localhost:5001/admin
```

Village survey:

```text
village_survey/index.html
```

Household survey:

```text
household_survey/index.html
```

You can open the survey HTML files directly in the browser, or run them with a local server like Live Server in VS Code.

## Short Explanation

Users fill the village or household survey forms. The forms send data to the backend API. The backend stores the data in SQL Server. The admin page is used to view and manage survey data.
