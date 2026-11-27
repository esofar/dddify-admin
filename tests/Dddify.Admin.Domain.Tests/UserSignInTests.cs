using Dddify.Admin.Domain.Aggregates.Users;
using Dddify.Admin.Domain.Events.Users;

namespace Dddify.Admin.Domain.Tests;

public class UserSignInTests
{
    [Fact]
    public void SignIn_Prepares_Once_And_Returns_The_Result()
    {
        var user = new User(Guid.NewGuid(), "hash", "Member", null, UserGender.Male,
            null, "member@example.com", "13800138000", Guid.NewGuid(), "Department");
        var signedInAt = DateTimeOffset.UtcNow;
        var session = new SignInSessionDetails("device", "browser", null, null, "refresh-hash",
            signedInAt.AddDays(7), true);
        var expectedResult = new object();
        var preparationCalls = 0;

        var result = user.SignIn(() =>
        {
            preparationCalls++;
            Assert.Null(user.LastLoginAt);
            Assert.Empty(user.DomainEvents);
            return (signedInAt, session, expectedResult);
        });

        Assert.Equal(1, preparationCalls);
        Assert.Same(expectedResult, result);
        Assert.Equal(signedInAt, user.LastLoginAt);
        var loginEvent = Assert.IsType<UserSignedInDomainEvent>(Assert.Single(user.DomainEvents));
        Assert.Equal(user.Id, loginEvent.UserId);
        Assert.Equal(signedInAt, loginEvent.SignedInAt);
        Assert.Equal(session, loginEvent.Session);
    }
}
