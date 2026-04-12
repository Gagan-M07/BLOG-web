/**
 * Form Validators for Frontend
 */

export const validators = {
  // Validate email
  email: (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  },

  // Validate password
  password: (password) => {
    return password && password.length >= 6;
  },

  // Validate name
  name: (name) => {
    return name && name.trim().length >= 2;
  },

  // Validate post title
  title: (title) => {
    return title && title.trim().length >= 5 && title.length <= 200;
  },

  // Validate post content
  content: (content) => {
    return content && content.trim().length >= 10;
  },

  // Validate comment
  comment: (comment) => {
    return comment && comment.trim().length >= 1 && comment.length <= 1000;
  }
};

// Get error message for field
export const getErrorMessage = (field, value) => {
  switch (field) {
    case 'email':
      return !value ? 'Email is required' : !validators.email(value) ? 'Invalid email format' : '';
    case 'password':
      return !value ? 'Password is required' : !validators.password(value) ? 'Password must be at least 6 characters' : '';
    case 'name':
      return !value ? 'Name is required' : !validators.name(value) ? 'Name must be at least 2 characters' : '';
    case 'title':
      return !value ? 'Title is required' : !validators.title(value) ? 'Title must be between 5-200 characters' : '';
    case 'content':
      return !value ? 'Content is required' : !validators.content(value) ? 'Content must be at least 10 characters' : '';
    case 'comment':
      return !value ? 'Comment is required' : !validators.comment(value) ? 'Comment must be between 1-1000 characters' : '';
    default:
      return '';
  }
};
