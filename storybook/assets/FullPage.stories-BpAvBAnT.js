import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-XwtndbO8.js";import{T as y}from"./TestRouter-aTZmWR32.js";import{P as l}from"./PluginHeader-BYj5MBI5.js";import{C as p}from"./Container-BGDEOnj4.js";import{T as t}from"./Text-DV8YMRKW.js";import{B as j}from"./BUIProvider-Dw3nvmIw.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CVZ5iPEd.js";import"./index-DU8jizSs.js";import"./utils-BhIf5lxl.js";import"./useObjectRef-BEP1v8vl.js";import"./useCollection-BndnMtCq.js";import"./CollectionBuilder-CVyZXGDc.js";import"./filterDOMProps-CpuExmp7.js";import"./openLink-BRPB1VdZ.js";import"./Hidden-Bc8osCFO.js";import"./keyboard-DDlMMhDZ.js";import"./getMetaValue-BnQKwjI_.js";import"./FocusScope-CogPBF-K.js";import"./useEvent-Cdt5XZO4.js";import"./useFocusRing-CraH8IUt.js";import"./I18nProvider-DJq88i7z.js";import"./usePress-DQK1N1pn.js";import"./textSelection-DTK5H4H6.js";import"./useControlledState-1v6WQkue.js";import"./Link-B75J5d8t.js";import"./useLink-DeIVjIj9.js";import"./useHover-DIsnItk4.js";import"./useLocalizedStringFormatter-gh-FmkTq.js";import"./Button-DaLl8OOj.js";import"./Label-B9lWQlbY.js";import"./useLabel-rfs9Oqx0.js";import"./useLabels-B9dVp-_0.js";import"./number-CChR3gIQ.js";import"./useButton-Cxkueug1.js";import"./Menu-CWWRWPkZ.js";import"./Autocomplete-yznldr4O.js";import"./useLoadMoreSentinel-Cyrdbde-.js";import"./Input-CJgYFk7e.js";import"./ListBox-DFY2ITzo.js";import"./SelectionIndicator-t-VV9ODE.js";import"./Separator-DW7Sd7_c.js";import"./Text-Bbc03GtI.js";import"./useListState-CnOmO8YL.js";import"./Dialog-1MhFweDU.js";import"./Heading-DZMC-Ypf.js";import"./useOverlayTriggerState-DWa3m2IM.js";import"./VisuallyHidden-D5l3jS6J.js";import"./animation-vgNRjuAj.js";import"./SearchField-D5VM5UFa.js";import"./FieldError-DnsedeH4.js";import"./Form-CpvJXGwi.js";import"./useFormValidation-Bt4raY-V.js";import"./useTextField-Dfsljon-.js";import"./useField-CZ5rorar.js";import"./useFormReset-B6VBHbji.js";import"./Virtualizer-DFzHz_7s.js";import"./useFilter-flvHCiR1.js";import"./getNodeText-CPnvYz7y.js";import"./BUIRoutingProvider-BCNRoSAj.js";import"./Link-DSqKmFls.js";import"./Tooltip-z8yszrEW.js";import"./useTooltipTriggerState-DKTem69w.js";import"./VisuallyHidden-BROt_sui.js";import"./Tabs-5KOFgN1K.js";import"./useHasTabbableChild-DEpBjQrF.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
