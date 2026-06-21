IF DB_ID('SurveyProjectDb') IS NULL
BEGIN
    CREATE DATABASE SurveyProjectDb;
END
GO

USE SurveyProjectDb;
GO

IF OBJECT_ID('dbo.HouseholdSurveySubmissions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.HouseholdSurveySubmissions
    (
        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        SubmittedAtUtc DATETIME2(3) NOT NULL,
        SurveyDate DATE NULL,
        Village NVARCHAR(120) NOT NULL,
        GramPanchayat NVARCHAR(120) NOT NULL,
        Block NVARCHAR(120) NOT NULL,
        District NVARCHAR(120) NOT NULL,
        State NVARCHAR(120) NOT NULL,
        RespondentName NVARCHAR(150) NOT NULL,
        HeadName NVARCHAR(150) NOT NULL,
        Contact NVARCHAR(20) NOT NULL,
        FilledBy NVARCHAR(150) NOT NULL,
        PayloadJson NVARCHAR(MAX) NOT NULL,
        ClientIp NVARCHAR(64) NULL,
        UserAgent NVARCHAR(512) NULL,
        CONSTRAINT CK_HouseholdSurveySubmissions_PayloadJson_ValidJson CHECK (ISJSON(PayloadJson) = 1)
    );

    CREATE INDEX IX_HouseholdSurveySubmissions_Location
        ON dbo.HouseholdSurveySubmissions (State, District, Block, Village);

    CREATE INDEX IX_HouseholdSurveySubmissions_SubmittedAtUtc
        ON dbo.HouseholdSurveySubmissions (SubmittedAtUtc);
END
GO

IF OBJECT_ID('dbo.VillageSurveySubmissions', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.VillageSurveySubmissions
    (
        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        SubmittedAtUtc DATETIME2(3) NOT NULL,
        SurveyDate DATE NULL,
        VillageId NVARCHAR(80) NULL,
        VillageName NVARCHAR(120) NOT NULL,
        GramPanchayat NVARCHAR(120) NOT NULL,
        Block NVARCHAR(120) NOT NULL,
        District NVARCHAR(120) NOT NULL,
        State NVARCHAR(120) NOT NULL,
        FilledBy NVARCHAR(150) NOT NULL,
        ContactNumber NVARCHAR(20) NULL,
        PayloadJson NVARCHAR(MAX) NOT NULL,
        ClientIp NVARCHAR(64) NULL,
        UserAgent NVARCHAR(512) NULL,
        CONSTRAINT CK_VillageSurveySubmissions_PayloadJson_ValidJson CHECK (ISJSON(PayloadJson) = 1)
    );

    CREATE INDEX IX_VillageSurveySubmissions_Location
        ON dbo.VillageSurveySubmissions (State, District, Block, VillageName);

    CREATE INDEX IX_VillageSurveySubmissions_SubmittedAtUtc
        ON dbo.VillageSurveySubmissions (SubmittedAtUtc);
END
GO
