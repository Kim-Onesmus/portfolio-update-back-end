import os
from unittest.mock import Mock, patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import AddBlog, AddImage, AddProject, AddReview


class AdminDashboardTests(TestCase):
    def test_dashboard_renders_for_authenticated_users(self):
        user = get_user_model().objects.create_user(username='onesmus-admin', password='test-password')
        self.client.force_login(user)

        response = self.client.get(reverse('adminPage'))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Dashboard overview')
        self.assertContains(response, 'Quick actions')
        self.assertContains(response, 'No projects yet')

    def test_admin_pages_use_the_tailwind_layout(self):
        user = get_user_model().objects.create_user(username='onesmus-admin', password='test-password')
        self.client.force_login(user)

        blog = AddBlog.objects.create(tittle='Test post', date='2026-01-01', image='', description='Test')
        image = AddImage.objects.create(tittle='top', image='')
        project = AddProject.objects.create(name='Test project', tittle='development', image='')
        review = AddReview.objects.create(name='Test reviewer', image='', messange='Test', rating=5)

        pages = [
            'addBlog', 'updateBlog', 'DeleteBlog',
            'addImage', 'updateImage', 'DeleteImage',
            'addProject', 'updateProject', 'DeleteProject',
            'addReview', 'updateReview', 'DeleteReview',
            'contact', 'logout',
        ]
        object_ids = {
            'Blog': blog.pk,
            'Image': image.pk,
            'Project': project.pk,
            'Review': review.pk,
        }

        for page in pages:
            if page.startswith(('update', 'Delete')):
                object_type = page.removeprefix('update').removeprefix('Delete')
                url = reverse(page, args=[object_ids[object_type]])
            else:
                url = reverse(page)

            with self.subTest(page=page):
                response = self.client.get(url)
                self.assertEqual(response.status_code, 200)
                self.assertContains(response, 'cdn.tailwindcss.com')
                self.assertNotContains(response, 'bootstrap')


class PortfolioContentTests(TestCase):
    def test_cv_projects_are_visible_on_the_portfolio(self):
        response = self.client.get(reverse('lipa_na_mpesa'))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Business Sales Executive')
        self.assertContains(response, 'DigniFlow')
        self.assertNotContains(response, 'Founder & Developer')
        self.assertEqual(response.content.count(b'/static/js/portfolio-chat.js'), 1)
        self.assertContains(response, '/portfolio-assistant/')
        self.assertContains(response, 'csrfmiddlewaretoken')


class PortfolioAssistantTests(TestCase):
    def test_answers_common_questions_without_an_openai_api_key(self):
        with patch('app.views.os.getenv', side_effect=lambda name, default=None: '' if name == 'OPENAI_API_KEY' else default):
            response = self.client.post(
                reverse('portfolio_assistant'),
                data={'message': 'What does Onesmus do?'},
                content_type='application/json',
            )

        self.assertEqual(response.status_code, 200)
        self.assertIn('full-stack web developer', response.json()['answer'])
        self.assertFalse(response.json()['ai_enabled'])
        self.assertIn('OpenAI is not configured', response.json()['notice'])

    @patch.dict(os.environ, {'OPENAI_API_KEY': 'test-key', 'OPENAI_MODEL': 'gpt-4o-mini'})
    @patch('app.views.requests.post')
    def test_returns_answer_from_openai(self, openai_post):
        openai_response = Mock(status_code=200)
        openai_response.json.return_value = {
            'choices': [{'message': {'content': 'Onesmus is a Django developer.'}}]
        }
        openai_post.return_value = openai_response

        response = self.client.post(
            reverse('portfolio_assistant'),
            data={'message': 'What does Onesmus do?'},
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'answer': 'Onesmus is a Django developer.'})
        self.assertEqual(openai_post.call_args.kwargs['headers']['Authorization'], 'Bearer test-key')
        self.assertIn('only questions about', openai_post.call_args.kwargs['json']['messages'][0]['content'])

    def test_rejects_questions_over_the_limit(self):
        response = self.client.post(
            reverse('portfolio_assistant'),
            data={'message': 'x' * 501},
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('500 characters', response.json()['message'])
