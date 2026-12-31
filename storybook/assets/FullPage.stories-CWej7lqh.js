import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-CwWUWm1g.js";import{T as y}from"./TestRouter-eA-EAEkk.js";import{P as l}from"./PluginHeader-33mb91-g.js";import{C as p}from"./Container-CBB0xgWG.js";import{T as t}from"./Text-DMNPg68o.js";import{B as j}from"./BUIProvider-BNSYUh1v.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C2_WtRPq.js";import"./index-BPbKNnGu.js";import"./utils-D7nbKrI_.js";import"./useObjectRef-C68pJqtT.js";import"./useCollection-4WwLtRtF.js";import"./CollectionBuilder-DMGXgG0x.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./Hidden-BUGSwUl5.js";import"./keyboard-BeX70i0V.js";import"./getMetaValue-C3VdDk0h.js";import"./FocusScope-DITPxq4V.js";import"./useEvent-C0a_1MvS.js";import"./useFocusRing-G-yx658D.js";import"./I18nProvider-TPxM0BmI.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./useControlledState-DAmgUGCS.js";import"./Link-BCLz76Ui.js";import"./useLink-D76Jos3u.js";import"./useHover-Dh4ML6J6.js";import"./useLocalizedStringFormatter-DuIk5TAx.js";import"./Button-DN4is_lb.js";import"./Label-DthpEucm.js";import"./useLabel-T72Tfjzj.js";import"./useLabels-BoECRFNF.js";import"./number-Dh88PPGK.js";import"./useButton-VDOwvPy8.js";import"./Menu-BBGPDWN4.js";import"./Autocomplete-CCMKYD0u.js";import"./useLoadMoreSentinel-ByCQBI9R.js";import"./Input-CP_I9nIa.js";import"./ListBox-7EyFxvNG.js";import"./SelectionIndicator-CbIBjjCq.js";import"./Separator-BDd1c6Os.js";import"./Text-DQ-42SdM.js";import"./useListState-FV-hLX9L.js";import"./Dialog-kRDylVN9.js";import"./Heading-DMLhF9OV.js";import"./useOverlayTriggerState-CWd1fJH4.js";import"./VisuallyHidden-D4Bh4sNW.js";import"./animation-BX7KC8Qw.js";import"./SearchField-rDxwDfuP.js";import"./FieldError-CpWpVS-h.js";import"./Form-B8guApj9.js";import"./useFormValidation-BC_osfdk.js";import"./useTextField-DjnXxrU0.js";import"./useField-2z1nt46U.js";import"./useFormReset-Clfh7wlV.js";import"./Virtualizer-fnN7zUTq.js";import"./useFilter-BZ5921JO.js";import"./getNodeText-CRVFphNL.js";import"./BUIRoutingProvider-DyDD-lQx.js";import"./Link-j9bBUkYW.js";import"./Tooltip-CjgAJXdm.js";import"./useTooltipTriggerState-BU15ORw4.js";import"./VisuallyHidden-D3EiJRWm.js";import"./Tabs-CynHci2A.js";import"./useHasTabbableChild-i5NkRWiF.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
