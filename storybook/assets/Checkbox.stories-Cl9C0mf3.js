import{j as e,p as m}from"./iframe-C4wVI7WI.js";import{T as l}from"./TestRouter-C84OFAAv.js";import{C as r}from"./Checkbox-BD7zuzJj.js";import{F as p}from"./Flex-BcTdVu0U.js";import{L as u}from"./Link-NOe81OO4.js";import"./preload-helper-PPVm8Dsz.js";import"./index-B1HG6wYE.js";import"./BUIProvider-DY-wFgik.js";import"./Checkbox-DqzFczAZ.js";import"./utils-ewblzD25.js";import"./useObjectRef-uwqfHyYc.js";import"./FieldError-CuEW9hCP.js";import"./Text-D3_y0yIJ.js";import"./Hidden-bWly5PMe.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./Form-C_HC_1TY.js";import"./useFormValidation-BFmE7M-X.js";import"./useFocusRing-DMYPntq8.js";import"./Label-o5WVDWpp.js";import"./useField-4Xh7EN7I.js";import"./useLabel-DmJkFqqm.js";import"./useLabels-CwIOiY75.js";import"./useToggle-DLoRkX5R.js";import"./useFormReset-Cap0wDmy.js";import"./usePress-DMTKYoWY.js";import"./textSelection-pahAuIJv.js";import"./getMetaValue-kpcALUvU.js";import"./useSlot-XcE6r-H3.js";import"./useToggleState-CvB_TOYM.js";import"./useControlledState-CYDoXxhW.js";import"./useHover-o6TVWPXr.js";import"./VisuallyHidden-CeQs1b_q.js";import"./index-DNYkB6fS.js";import"./useLink-DjbWDtJO.js";import"./getNodeText-CnNBcHYx.js";import"./BUIRoutingProvider-3MXSP5uP.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
