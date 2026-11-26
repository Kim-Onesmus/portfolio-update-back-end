from django import forms
from .models import AddBlog, AddImage, AddProject, AddReview


INPUT_CLASS = (
    'block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-800 '
    'shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 '
    'focus:ring-4 focus:ring-blue-100'
)
FILE_CLASS = (
    'block w-full cursor-pointer rounded-xl border border-slate-300 bg-white text-sm text-slate-700 '
    'file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 '
    'file:font-semibold file:text-blue-700 hover:file:bg-blue-100'
)


class BlogForm(forms.ModelForm):
    class Meta:
        model = AddBlog
        fields = '__all__'
        widgets = {
            'tittle': forms.TextInput(attrs={'class': INPUT_CLASS, 'placeholder': 'Post title'}),
            'date': forms.DateInput(attrs={'class': INPUT_CLASS, 'type': 'date'}, format='%Y-%m-%d'),
            'image': forms.ClearableFileInput(attrs={'class': FILE_CLASS}),
            'description': forms.Textarea(attrs={
                'class': INPUT_CLASS,
                'placeholder': 'Write a short post description',
                'rows': 5,
            }),
        }


class ImageForm(forms.ModelForm):
    class Meta:
        model = AddImage
        fields = '__all__'
        widgets = {
            'tittle': forms.Select(attrs={'class': INPUT_CLASS}),
            'image': forms.ClearableFileInput(attrs={'class': FILE_CLASS}),
        }


class ProjectForm(forms.ModelForm):
    class Meta:
        model = AddProject
        fields = '__all__'
        widgets = {
            'name': forms.TextInput(attrs={'class': INPUT_CLASS, 'placeholder': 'Project name'}),
            'tittle': forms.Select(attrs={'class': INPUT_CLASS}),
            'image': forms.ClearableFileInput(attrs={'class': FILE_CLASS}),
        }


class ReviewForm(forms.ModelForm):
    class Meta:
        model = AddReview
        fields = '__all__'
        widgets = {
            'name': forms.TextInput(attrs={'class': INPUT_CLASS, 'placeholder': 'Reviewer name'}),
            'profession': forms.TextInput(attrs={'class': INPUT_CLASS, 'placeholder': 'Profession'}),
            'image': forms.ClearableFileInput(attrs={'class': FILE_CLASS}),
            'rating': forms.NumberInput(attrs={'class': INPUT_CLASS, 'min': '0', 'max': '5'}),
            'messange': forms.Textarea(attrs={
                'class': INPUT_CLASS,
                'placeholder': 'Write the review',
                'rows': 5,
            }),
            'is_approved': forms.CheckboxInput(attrs={
                'class': 'h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500',
            }),
        }
