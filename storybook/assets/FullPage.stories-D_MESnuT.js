import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-Dp8v_Dt_.js";import{T as y}from"./TestRouter-BQyM7ePv.js";import{P as l}from"./PluginHeader-CHOkk5y1.js";import{C as p}from"./Container-8sUWUOE9.js";import{T as t}from"./Text-_VZo2Lv_.js";import{B as j}from"./BUIProvider-DnhFwrGv.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DAgBdbrS.js";import"./index-9569GYu0.js";import"./utils-D1dem5_e.js";import"./useObjectRef-BMdFgWXI.js";import"./useCollection-zEg6dJTT.js";import"./useFocusRing-CNs5ucQU.js";import"./Hidden-9zpKJfme.js";import"./keyboard-Dz6S-Gu9.js";import"./getMetaValue-Bp2OJ99Z.js";import"./FocusScope-CNfQ7B2L.js";import"./useEvent-DIIndjC0.js";import"./I18nProvider-sGzTRj-X.js";import"./usePress-CkXKMP1b.js";import"./textSelection-CIHvGMR4.js";import"./useControlledState-C1VxP1c0.js";import"./Link-BtjqU6eQ.js";import"./useLink-CfecEvLH.js";import"./useHover-BdZPAHzo.js";import"./useLocalizedStringFormatter-hxGdwEx3.js";import"./Button-DTKtDuH7.js";import"./Label-CnFis3UY.js";import"./useLabel-DofGnKws.js";import"./useLabels-D08yq33g.js";import"./number-D_dCMQp5.js";import"./useButton-BT9GlH7M.js";import"./Menu-ClFifd1u.js";import"./Autocomplete-5WhRL4G-.js";import"./useLoadMoreSentinel-DejzMJ5B.js";import"./Input-Bcj6wd7-.js";import"./ListBox-DvseuRFz.js";import"./SelectionIndicator-CdBk4-Q0.js";import"./Text-DahvfHRC.js";import"./useListState-CMKs8opl.js";import"./Dialog-DQGt4otC.js";import"./Heading-B55oDY8-.js";import"./useOverlayTriggerState-Bqdu-v16.js";import"./VisuallyHidden-B-PkoDpj.js";import"./animation-CHDfCjtg.js";import"./SearchField-BczqFX35.js";import"./FieldError-CZvA-lp5.js";import"./Form-DrCmL0HC.js";import"./useFormValidation-WOi7iJj1.js";import"./useTextField-DnGJViow.js";import"./useField-B30HK8Bm.js";import"./useFormReset-D8QaXzcf.js";import"./Virtualizer-C1zyhczH.js";import"./useFilter-CkDZ9AAO.js";import"./getNodeText-BhQS3jDR.js";import"./BUIRoutingProvider-BE2XJalf.js";import"./Link-BlrDCCRo.js";import"./Tooltip-CWxpeleD.js";import"./useTooltipTriggerState-C7UUoxzP.js";import"./VisuallyHidden-C58fBb17.js";import"./Tabs-uIUkLe3J.js";import"./useHasTabbableChild-Ddz10rnD.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
