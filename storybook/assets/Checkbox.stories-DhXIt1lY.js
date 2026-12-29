import{j as e,p as m}from"./iframe-BlM7CLkO.js";import{T as l}from"./TestRouter-Bi1yshMR.js";import{C as r}from"./Checkbox-Cfj0pqTN.js";import{F as p}from"./Flex-CT4dG7Cm.js";import{L as u}from"./Link-CTQx4k5_.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CAGuPtvf.js";import"./BUIProvider-Cytnwey5.js";import"./Checkbox-wiedxxkm.js";import"./utils-DHEiC6Yn.js";import"./useObjectRef-BMvc92QP.js";import"./FieldError-BDLbjLQk.js";import"./Text-DSlNOT5Z.js";import"./Hidden-CU2OIGYY.js";import"./filterDOMProps-B-YFMZb8.js";import"./openLink-Dq5Cq5iB.js";import"./Form-k30rLOcx.js";import"./useFormValidation-CrFGdp23.js";import"./useFocusRing-CNlkCidc.js";import"./Label-D7q7qmGT.js";import"./useField-56w8EkjX.js";import"./useLabel-B__aqb2k.js";import"./useLabels-D0JVfXcn.js";import"./useToggle-D1pWjhVy.js";import"./useFormReset-BYbtmJ2F.js";import"./usePress-7sQkh8Cu.js";import"./textSelection-BsZlXkOW.js";import"./getMetaValue-DlCq8zHr.js";import"./useSlot-DAJBrNEx.js";import"./useToggleState-DEfI6i8Y.js";import"./useControlledState-jPc9rnMy.js";import"./useHover-BwqHJ5XO.js";import"./VisuallyHidden-BXh6VJBL.js";import"./index-8GNOmm5-.js";import"./useLink-YvKtTwK6.js";import"./getNodeText-BW8hq2BA.js";import"./BUIRoutingProvider-D-Vbw4ec.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
